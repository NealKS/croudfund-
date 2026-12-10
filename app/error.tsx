"use client";
import { Button } from "@/components/ui";
export default function ErrorPage({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <div className="shell section text-center">
      <h1 className="display text-5xl">A LITTLE BUMP IN THE ROAD.</h1>
      <p className="my-6">
        Something didn’t load. Give your next good thing another try.
      </p>
      <Button onClick={retry}>Try again</Button>
    </div>
  );
}
