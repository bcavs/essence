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

        // WebKit presents aria-pressed objects as switches and the inventory
        // handle as a group. Their accessible names are stable across roles.
        func control(_ label: String) -> XCUIElement {
            let match = app.descendants(matching: .any)
                .matching(NSPredicate(format: "label ==[c] %@", label)).firstMatch
            XCTAssertTrue(match.waitForExistence(timeout: 45), "Missing control: \(label)")
            return match
        }

        control("Draw Weight, 100 units left").tap()
        control("Tank 1, empty").tap()
        _ = control("Tank 1, 35 units of Weight")
        _ = control("Draw Weight, 65 units left")
        app.terminate()
        app.launch()
        control("Tank 1, 35 units of Weight").tap()
        control("Stone I").tap()
        _ = control("Draw Weight, 100 units left")
        _ = control("Tank 1, empty")
        control("Inventory, 10 objects in drawer").tap()
        control("Stone II").tap()
        control("Swap in").tap()
        _ = control("Draw Weight, 100 units left")
        let selection = app.staticTexts.matching(NSPredicate(format: "label ==[c] %@", "Stone II"))
        XCTAssertTrue(selection.firstMatch.waitForExistence(timeout: 15))
        #else
        throw XCTSkip("This test uses a separate save in the simulator.")
        #endif
    }
}
