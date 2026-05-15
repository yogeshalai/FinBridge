import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-mesh">
      <div className="text-center">
        <p className="text-7xl font-bold gradient-text">404</p>
        <p className="mt-3 text-muted-foreground">
          That page didn't make it through review.
        </p>
        <Button asChild variant="gradient" className="mt-6">
          <Link href="/">Back to FinBridge</Link>
        </Button>
      </div>
    </div>
  );
}
