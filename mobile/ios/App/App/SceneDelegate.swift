import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = AppViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

/// The web page does not cover the whole screen: the status bar, the home
/// indicator and the space behind the keyboard stay native. The page follows
/// the phone's light/dark setting but also has its own switch, so those
/// areas take the page's background colour, and the status bar text the
/// matching contrast. The window's own appearance is left alone: forcing
/// it would hide the phone's setting from the page.
final class AppViewController: CAPBridgeViewController {
    private var pageColorObservation: NSKeyValueObservation?
    private var pageIsDark = false

    override var preferredStatusBarStyle: UIStatusBarStyle {
        return pageIsDark ? .lightContent : .darkContent
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        pageColorObservation = webView?.observe(\.underPageBackgroundColor, options: [.initial, .new]) { [weak self] webView, _ in
            DispatchQueue.main.async { self?.applyPageColor(webView.underPageBackgroundColor) }
        }
    }

    private func applyPageColor(_ color: UIColor?) {
        guard let color = color, let webView = webView else { return }
        webView.backgroundColor = color
        webView.scrollView.backgroundColor = color
        view.window?.backgroundColor = color
        var white: CGFloat = 1
        color.getWhite(&white, alpha: nil)
        pageIsDark = white < 0.5
        setNeedsStatusBarAppearanceUpdate()
    }
}
