import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/integracao")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { tratarIntegracao } = await import("@/lib/integracao.server");
        return tratarIntegracao(request);
      },
    },
  },
});
