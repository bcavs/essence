import XCTest

final class WorkbenchTests: XCTestCase {
    @MainActor
    func testTankSurvivesRelaunch() throws {
        #if targetEnvironment(simulator)
        continueAfterFailure = false
        let app = XCUIApplication()
        // Use a separate directory across both launches; leave personal saves alone.
        app.launchEnvironment["ESSENCE_TEST_SESSION"] = UUID().uuidString

        // WebKit presents aria-pressed objects as switches and the inventory
        // handle as a group. Their accessible names are stable across roles.
        func element(_ name: String) -> XCUIElement {
            app.descendants(matching: .any)
                .matching(NSPredicate(format: "label ==[c] %@", name)).firstMatch
        }
        @discardableResult
        func waitFor(_ label: String) -> XCUIElement {
            let match = element(label)
            XCTAssertTrue(match.waitForExistence(timeout: 45), "Missing \(label) in \(app.debugDescription)")
            return match
        }
        func start() {
            app.launch()
            _ = waitFor("Tank 2, empty")
            // WebKit can expose controls while the native launch cover is still visible.
            let finished = NSPredicate(format: "exists == false")
            let ready = XCTNSPredicateExpectation(predicate: finished, object: app.progressIndicators.firstMatch)
            XCTAssertEqual(XCTWaiter.wait(for: [ready], timeout: 60), .completed)
        }
        func tap(_ label: String) {
            let match = waitFor(label)
            let visible = XCTNSPredicateExpectation(predicate: NSPredicate(format: "hittable == true"), object: match)
            XCTAssertEqual(XCTWaiter.wait(for: [visible], timeout: 30), .completed, "Cannot tap \(label)")
            match.tap()
        }

        start()
        tap("Draw Weight, 100 units left")
        waitFor("Tap a target or the source to cancel.")
        tap("Tank 1, empty")
        waitFor("Tank 1, 35 units of Weight")
        waitFor("Draw Weight, 65 units left")
        app.terminate()
        start()
        tap("Tank 1, 35 units of Weight")
        waitFor("Tap the same tank to cancel.")
        tap("Stone I")
        waitFor("Draw Weight, 100 units left")
        waitFor("Tank 1, empty")
        tap("Inventory, 10 objects in drawer")
        tap("Stone II")
        tap("Swap in")
        waitFor("Stone II on the dial.")
        waitFor("Draw Weight, 100 units left")
        #else
        throw XCTSkip("This test uses a separate save in the simulator.")
        #endif
    }
}
