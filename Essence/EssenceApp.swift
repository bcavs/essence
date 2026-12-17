import SwiftUI

@main
struct EssenceApp: App {
    var body: some Scene {
        WindowGroup {
            WorkshopScreen()
                .preferredColorScheme(.dark)
                .statusBarHidden(true)
        }
    }
}

enum BenchPhase {
    case opening, playing, failed
}

private struct WorkshopScreen: View {
    @State private var phase: BenchPhase = .opening
    @State private var session = UUID()
    @State private var saveError = false

    var body: some View {
        ZStack {
            Color("LaunchBackground").ignoresSafeArea()
            GameView(phase: $phase, saveError: $saveError)
                .id(session)
                .ignoresSafeArea()
                .allowsHitTesting(phase == .playing)
            if phase != .playing {
                VStack(spacing: 20) {
                    Image(systemName: "drop.fill")
                        .font(.system(size: 46))
                        .foregroundStyle(.mint.gradient)
                        .accessibilityHidden(true)
                    Text("Essence").font(.largeTitle.bold())
                    if phase == .opening {
                        ProgressView("Opening the workshop…")
                    } else {
                        Text("The workshop couldn’t open.")
                        Button("Try again") {
                            phase = .opening
                            session = UUID()
                        }
                        .buttonStyle(.borderedProminent)
                    }
                }
                .font(.system(.body, design: .serif))
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Color("LaunchBackground").ignoresSafeArea())
            }
        }
        .tint(.mint)
        .alert("Progress couldn’t be saved", isPresented: $saveError) {
            Button("OK", role: .cancel) {}
        } message: {
            Text("Check your iPhone’s available storage. The workshop will try again on your next move.")
        }
    }
}
