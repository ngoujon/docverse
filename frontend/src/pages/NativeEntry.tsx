import { Navigate } from "../router";
import { nativeEntryTarget } from "../native";

/** Home of the mobile app (see nativeEntryTarget). Browser-only page. */
export default function NativeEntry() {
  return <Navigate to={nativeEntryTarget(window.location)} replace />;
}
