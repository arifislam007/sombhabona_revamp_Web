import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { formatDate } from "@/lib/admin-data";
import { thumbnailUrl, watchUrl } from "@/lib/video-links";
import { TableShell, td, th } from "@/components/admin/list-tools";
import { AddVideoForm, VideoActions } from "@/components/admin/video-admin";

export const metadata: Metadata = { title: "Videos" };

export default async function VideosPage() {
  await requireAdmin();
  const videos = await prisma.video.findMany({ orderBy: { createdAt: "desc" } });
  const shown = videos.filter((v) => v.visible).length;

  return (
    <>
      <h1 className="mb-2 font-display text-2xl font-bold text-foreground">Videos</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Shown in the About section of the home page, next to the main video. Newest first; the website shows up to 12
        visible videos. {shown} of {videos.length} currently visible.
      </p>

      <AddVideoForm />

      <TableShell label="Videos" empty={videos.length === 0}>
        <thead className="border-b border-border bg-muted/40">
          <tr>
            <th scope="col" className={th}>Video</th>
            <th scope="col" className={th}>Title</th>
            <th scope="col" className={th}>Added (Dhaka)</th>
            <th scope="col" className={th}>On website</th>
            <th scope="col" className={th}>Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {videos.map((v) => {
            const thumb = thumbnailUrl(v);
            return (
              <tr key={v.id} className={v.visible ? "" : "opacity-60"}>
                <td className={td}>
                  <a href={watchUrl(v)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 underline-offset-2 hover:underline">
                    {thumb ? (
                      // Admin-only preview from YouTube's image server; not worth next/image here.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt="" width={96} height={54} className="h-[54px] w-24 rounded-md object-cover bg-muted" />
                    ) : (
                      <span className="flex h-[54px] w-24 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">Drive</span>
                    )}
                    <span className="text-xs text-muted-foreground">{v.provider === "YOUTUBE" ? "YouTube" : "Google Drive"} ↗</span>
                  </a>
                </td>
                <td className={td}>{v.title ?? <span className="text-muted-foreground">—</span>}</td>
                <td className={`${td} whitespace-nowrap`}>{formatDate(v.createdAt)}</td>
                <td className={td}>{v.visible ? "Visible" : "Hidden"}</td>
                <td className={td}>
                  <VideoActions id={v.id} visible={v.visible} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </TableShell>
    </>
  );
}
