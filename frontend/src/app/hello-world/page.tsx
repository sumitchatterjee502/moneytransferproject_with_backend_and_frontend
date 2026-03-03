import { ProtectedRoute } from "@/features/auth/protected-route";
import { HelloWorldComponent } from "@/features/hello-world-component";

export default function HelloWorldPage() {
  return (
    <ProtectedRoute>
      <HelloWorldComponent />
    </ProtectedRoute>
  );
} 