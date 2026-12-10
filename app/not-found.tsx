import { Button } from "@/components/ui";
export default function NotFound() {
  return (
    <div className="shell section text-center">
      <p className="mb-6 text-7xl" aria-hidden="true">
        ✳
      </p>
      <h1 className="display text-5xl">A LITTLE OFF THE BEATEN PATH.</h1>
      <p className="my-6">
        This page doesn’t exist. Your next favorite idea might.
      </p>
      <Button href="/explore">Explore projects</Button>
    </div>
  );
}
