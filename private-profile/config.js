// Public client settings only. Complete the API URL and delegated scope after tenant setup.
// Never put a client secret, profile JSON or user object ID in this browser configuration.
import { authConfig } from "/auth/config.js";
export const privateProfileConfig = {
  clientId: authConfig.clientId,
  tenantId: authConfig.tenantId,
  redirectPath: "/private-profile/",
  apiUrl: "",
  apiScope: ""
};
