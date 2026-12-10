import { ProjectDetail } from "@/components/project-detail";
import { projects } from "@/lib/mock";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  return {
    title: project?.title || "Your bold project",
    description: project?.description,
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <ProjectDetail
      slug={slug}
      initial={projects.find((p) => p.slug === slug)}
    />
  );
}
