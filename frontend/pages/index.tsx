import LandingPage from "../src/pages/public/LandingPage";
import NativeEntry from "../src/pages/NativeEntry";
import { NATIVE_APP } from "../src/native";
import { clientOnlyPage } from "../src/pageKinds";

// The mobile app has no marketing landing page: its home is an entry point
// that forwards to the dashboard (or to the route the app was reloaded at).
export default NATIVE_APP ? clientOnlyPage(NativeEntry) : LandingPage;
