import XCTest

final class WorkbenchTests: XCTestCase {
    @MainActor
    func testTankSurvivesRelaunch() throws {
        #if targetEnvironment(simulator)
        continueAfterFailure = false
        let app = XCUIApplication()
        // Use a separate directory across both launches; leave personal saves alone.
        app.launchEnvironment["ESSENCE_TEST_SESSION"] = UUID().uuidString
        app.launch()

        func button(_ label: String) -> XCUIElement {
            let match = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", label)).firstMatch
            XCTAssertTrue(match.waitForExistence(timeout: 25), "Missing \(label) in \(app.debugDescription)")
            return match
        }

        button("Draw Weight, 100").tap()
        button("Tank 1, empty").tap()
        _ = button("Tank 1, 35 units of Weight")
        _ = button("Draw Weight, 65")
        app.terminate()
        app.launch()
        button("Tank 1, 35 units of Weight").tap()
        button("Stone I").tap()
        _ = button("Draw Weight, 100")
        _ = button("Tank 1, empty")
        button("Inventory, 10").tap()
        button("Stone II").tap()
        button("Swap in").tap()
        _ = button("Draw Weight, 100")
        #else
        throw XCTSkip("This test uses a separate save in the simulator.")
        #endif
    }
}
