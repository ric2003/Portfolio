"use client";

import Image, { getImageProps } from "next/image";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { caseStudyImageSizes, projectOrder, projects, type Project } from "@/lib/projects";
import { ProjectPreview } from "@/components/project-preview";
import { RacingDemo } from "@/components/racing-demo";
import { ExternalLinkButton } from "@/components/external-link-button";
import { getProjectStudy } from "@/lib/project-studies";
import { TransitionLink, titleMorph } from "@/components/view-transition";

// Kept referenced so an in-flight preload is never discarded.
const preloads = new Map<string, HTMLImageElement>();

/** Loads a case study's hero image ahead of the click, so the page transition doesn't wait on it. */
function preloadCaseStudyImage(project: Project) {
  if (project.preview) return;
  const src = typeof project.image === "string"
    ? project.image
    : project.image[document.documentElement.classList.contains("dark") ? "dark" : "light"];
  if (preloads.has(src)) return;
  const { props } = getImageProps({ src, alt: "", fill: true, sizes: caseStudyImageSizes });
  const image = document.createElement("img");
  if (props.sizes) image.sizes = props.sizes;
  if (props.srcSet) image.srcset = props.srcSet;
  image.src = props.src;
  preloads.set(src, image);
}

function ProjectScreenshot({ project, title, mobile = false }: {
  project: Project;
  title: string;
  mobile?: boolean;
}) {
  const images = typeof project.image === "string"
    ? [{ src: project.image, className: "" }]
    : [{ src: project.image.light, className: "dark:hidden" }, { src: project.image.dark, className: "hidden dark:block" }];
  return (
    <div className={`relative flex items-center justify-center overflow-hidden border-b border-border bg-muted/50 ${mobile ? "h-72" : "aspect-video"}`}>
      {/* Phone screenshots rise from the bottom edge, cropped like a product shot. */}
      <div className={mobile ? "absolute top-7 left-1/2 w-[62%] max-w-60 sm:w-[82%] -translate-x-1/2 aspect-[1170/2532] overflow-hidden rounded-[1.25rem] ring-1 ring-black/10 shadow-2xl shadow-black/40 transition-transform duration-300 group-hover:-translate-y-1.5 motion-reduce:transform-none dark:ring-white/10" : "relative h-full w-full"}>
        {images.map(({ src, className }) => (
          <Image key={src} src={src} alt={title} fill loading="eager" sizes={mobile ? "(max-width: 639px) 62vw, 200px" : "(max-width: 639px) 100vw, 424px"} className={`object-cover object-top ${className}`} />
        ))}
      </div>
    </div>
  );
}

export function ProjectBento() {
  const { t, i18n } = useTranslation();
  const language = i18n.language.startsWith("pt") ? "pt" : "en";

  // Preload as each card scrolls into view, like Next.js prefetches the route itself.
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const project = projects.find((item) => `project-${item.slug}` === entry.target.id);
        if (project) preloadCaseStudyImage(project);
      }
    });
    document.querySelectorAll("#projects article").forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, []);

  return (
    <section id="projects" className="mb-20 scroll-mt-8">
      <h2 className="mb-7 text-xl font-bold">{t("projects.title")}</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
        {projectOrder.map((slug, index) => {
          const project = projects.find((item) => item.slug === slug)!;
          const title = getProjectStudy(project, language).title;
          const racing = slug === "racing-game";
          return (
            <article key={slug} id={`project-${slug}`} className={`project-card scroll-mt-24 group relative isolate flex flex-col overflow-hidden rounded-2xl border border-border bg-muted/30 transition-colors hover:border-foreground/30 ${racing ? "sm:col-span-6" : index < 3 ? "sm:col-span-3" : "sm:col-span-2"}`}>
              {project.preview ? (
                <ProjectPreview src={project.preview.video} webm={project.preview.webm} aspectRatio={project.preview.aspectRatio} poster={project.preview.poster} title={title} playLabel={t("projects.play_preview")} pauseLabel={t("projects.pause_preview")} />
              ) : <ProjectScreenshot project={project} title={title} mobile={index > 2} />}
              <div className="flex flex-1 flex-col p-5">
                <h3 className={`${racing ? "text-2xl sm:text-3xl" : index < 3 ? "text-xl" : "text-base"} font-semibold tracking-tight`}>
                  <span data-project-title className="inline-block leading-[1.1]" style={titleMorph.slug === slug ? { viewTransitionName: "project-title" } : undefined}>{title}</span>
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t(`projects.items.${slug}.subtitle`)}</p>
                {racing && <RacingDemo />}
                {!racing && project.viewProject && (
                  <div className="mt-4">
                    <ExternalLinkButton href={project.viewProject}>{t("projects.visit_site")}</ExternalLinkButton>
                  </div>
                )}
                <div className="mt-auto flex justify-end pt-4">
                  <TransitionLink href={`/projects/${slug}`} onPointerEnter={() => preloadCaseStudyImage(project)} onPointerDown={() => preloadCaseStudyImage(project)} onClick={(event) => { titleMorph.slug = null; document.querySelectorAll<HTMLElement>("[data-project-title]").forEach((heading) => { heading.style.viewTransitionName = ""; }); const heading = event.currentTarget.closest("article")?.querySelector<HTMLElement>("[data-project-title]"); if (heading) heading.style.viewTransitionName = "project-title"; }} aria-label={`${t("projects.show_details")}: ${title}`} className="project-details text-xs font-medium text-muted-foreground underline-offset-4 after:absolute after:inset-0 after:z-10 focus-visible:outline-none">
                    <span className="project-details-label">{t("projects.show_details")}</span>
                  </TransitionLink>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
