import { AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui";

export function SetupNotice() {
  return (
    <Card className="border-amber-300 bg-amber-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          Supabase no está configurado
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-zinc-800">
        <p>
          Copia <code className="rounded bg-white px-1 font-mono">.env.local.example</code> a{" "}
          <code className="rounded bg-white px-1 font-mono">.env.local</code>, completa{" "}
          <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> y{" "}
          <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, y reinicia el servidor.
        </p>
        <p>
          Luego ejecuta <code className="rounded bg-white px-1 font-mono">supabase/schema.sql</code> en el SQL Editor.
        </p>
      </CardContent>
    </Card>
  );
}
