import SwiftUI
import UIKit
import WebKit

struct GameView: UIViewRepresentable {
    @Binding var phase: BenchPhase
    @Binding var saveError: Bool

    func makeCoordinator() -> Coordinator {
        Coordinator(phase: $phase, saveError: $saveError)
    }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .nonPersistent()
        configuration.mediaTypesRequiringUserActionForPlayback = []
        configuration.userContentController.add(context.coordinator, name: "essence")

        let view = WKWebView(frame: .zero, configuration: configuration)
        view.navigationDelegate = context.coordinator
        view.isOpaque = false
        view.backgroundColor = .clear
        view.scrollView.backgroundColor = .clear
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.scrollView.bounces = false
        view.scrollView.isScrollEnabled = false
        view.scrollView.pinchGestureRecognizer?.isEnabled = false
        view.allowsLinkPreview = false
        context.coordinator.open(in: view)
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}

    static func dismantleUIView(_ view: WKWebView, coordinator: Coordinator) {
        view.navigationDelegate = nil
        view.configuration.userContentController.removeScriptMessageHandler(forName: "essence")
        view.stopLoading()
    }

    @MainActor
    final class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
        private let phase: Binding<BenchPhase>
        private let saveError: Binding<Bool>
        private let store = WorkshopStore()
        private let page = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Game")
        private var reportedSaveFailure = false
        private var recovering = false

        init(phase: Binding<BenchPhase>, saveError: Binding<Bool>) {
            self.phase = phase
            self.saveError = saveError
        }

        func open(in view: WKWebView) {
            guard let page else {
                DispatchQueue.main.async { self.phase.wrappedValue = .failed }
                return
            }
            do {
                let scripts = view.configuration.userContentController
                scripts.removeAllUserScripts()
                if let data = try store.restore() {
                    // Inject only base64, never interpolate user-controlled JavaScript.
                    let script = "globalThis.essenceRestore = '\(data.base64EncodedString())';"
                    scripts.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentStart,
                                                       forMainFrameOnly: true))
                }
                view.loadFileURL(page, allowingReadAccessTo: page)
            } catch {
                // Avoid overwriting an inaccessible save with a fresh game.
                DispatchQueue.main.async { self.phase.wrappedValue = .failed }
            }
        }

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let page, action.targetFrame?.isMainFrame == true,
                  action.request.url?.standardizedFileURL == page.standardizedFileURL else {
                decisionHandler(.cancel)
                return
            }
            decisionHandler(.allow)
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
                     withError error: Error) {
            phase.wrappedValue = .failed
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            phase.wrappedValue = .failed
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            // A script failure should offer a retry instead of an endless spinner.
            DispatchQueue.main.asyncAfter(deadline: .now() + 6) { [weak self] in
                if self?.phase.wrappedValue == .opening { self?.phase.wrappedValue = .failed }
            }
        }

        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            guard !recovering else {
                phase.wrappedValue = .failed
                return
            }
            recovering = true
            phase.wrappedValue = .opening
            open(in: webView)
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.frameInfo.isMainFrame, message.name == "essence",
                  let payload = message.body as? [String: String] else { return }
            switch payload["event"] {
            case "ready":
                recovering = false
                phase.wrappedValue = .playing
            case "failed":
                phase.wrappedValue = .failed
            case "save":
                guard let json = payload["json"] else { return }
                do {
                    try store.save(json)
                    reportedSaveFailure = false
                } catch {
                    if !reportedSaveFailure { saveError.wrappedValue = true }
                    reportedSaveFailure = true
                }
            case "transfer":
                UIImpactFeedbackGenerator(style: .soft).impactOccurred()
            case "discovery", "sale", "upgrade":
                UINotificationFeedbackGenerator().notificationOccurred(.success)
            case "drawer":
                UISelectionFeedbackGenerator().selectionChanged()
            default:
                break
            }
        }
    }
}
