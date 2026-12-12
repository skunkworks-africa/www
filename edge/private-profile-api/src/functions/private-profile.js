import { app } from "@azure/functions";
import { ManagedIdentityCredential } from "@azure/identity";
import { SecretClient } from "@azure/keyvault-secrets";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { createPrivateProfileHandler, readConfig } from "../private-profile.mjs";

let handler;
function createEntraVerifier() {
  const keys = new Map();
  return async (token, config) => {
    const issuer = "https://login.microsoftonline.com/" + config.tenant + "/v2.0";
    const jwksUrl = "https://login.microsoftonline.com/" + config.tenant + "/discovery/v2.0/keys";
    if (!keys.has(jwksUrl)) keys.set(jwksUrl, createRemoteJWKSet(new URL(jwksUrl)));
    const { payload } = await jwtVerify(token, keys.get(jwksUrl), {
      audience: config.audience, issuer, algorithms: ["RS256"],
      requiredClaims: ["exp", "iat", "oid", "tid", "scp", "azp"], clockTolerance: 30
    });
    return payload;
  };
}
async function dispatch(request) {
  try {
    const config = readConfig(process.env);
    if (!handler) {
      const credential = new ManagedIdentityCredential(process.env.PRIVATE_PROFILE_MANAGED_IDENTITY_CLIENT_ID || undefined);
      const secrets = new SecretClient(config.keyVaultUrl, credential);
      handler = createPrivateProfileHandler({
        config, verifyToken: createEntraVerifier(),
        getProfile: async () => {
          const secret = await secrets.getSecret(config.secretName);
          if (!secret.value) throw new Error("Profile secret is empty");
          return JSON.parse(secret.value);
        }
      });
    }
    return await handler(request);
  } catch {
    return { status: 503, jsonBody: { error: "Private profile unavailable" }, headers: { "Cache-Control": "no-store, max-age=0", Pragma: "no-cache" } };
  }
}
app.http("private-profile-get", { methods: ["GET"], authLevel: "anonymous", route: "api/private-profile", handler: dispatch });
