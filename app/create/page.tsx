import { Suspense } from "react";
import { CreateProject } from "@/components/create-project";

export const metadata = { title: "Start a project" };

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="shell section">
          <div className="mx-auto max-w-3xl">
            <div className="skeleton h-96 rounded-card border-[3px] border-ink" />
          </div>
        </div>
      }
    >
      <CreateProject />
    </Suspense>
  );
}
