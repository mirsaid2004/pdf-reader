import { Button } from "@/components/ui/button";

import { signInWithProvider } from "../actions/sign-in";
import { AUTH_PROVIDERS } from "../lib/providers";
import { ProviderIcon } from "./provider-icon";

export function SignInButtons({ callbackUrl }: { callbackUrl: string }) {
  return (
    <div className="flex flex-col gap-3">
      {AUTH_PROVIDERS.map((provider) => (
        <form key={provider.id} action={signInWithProvider}>
          <input type="hidden" name="provider" value={provider.id} />
          <input type="hidden" name="callbackUrl" value={callbackUrl} />
          <Button
            type="submit"
            variant="outline"
            size="lg"
            className="w-full gap-3 text-base"
          >
            <ProviderIcon provider={provider.id} />
            {provider.label}
          </Button>
        </form>
      ))}
    </div>
  );
}
