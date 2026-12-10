import { requireUser } from "@/server/auth";
import { PageTitle } from "@/components/admin/ui";
import { MediaLibrary } from "@/components/admin/MediaLibrary";
import { storageDriver } from "@/server/storage";

export default async function MediaPage() {
  await requireUser("media.manage");
  return (
    <>
      <PageTitle title="Media library" sub={`Storage driver: ${storageDriver() === "s3" ? "S3-compatible (Cloudflare R2)" : "local disk (set S3_* variables to use R2)"}`} />
      <MediaLibrary />
    </>
  );
}
