import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const retention = 30;
const sourceBucket = "team-assets";
const backupBucket = "team-asset-backups";
type Snapshot = {
  captured_at: string;
  assets: { file_path: string | null }[];
  versions: { before_data: { file_path: string | null } | null; after_data: { file_path: string | null } }[];
};

function check<T>(result: { data: T | null; error: unknown }): T {
  if (result.error || result.data === null) throw new Error("Storage or snapshot operation failed.", { cause: result.error });
  return result.data;
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  const secret = Deno.env.get("ASSET_BACKUP_KEY");
  if (!secret || request.headers.get("x-asset-backup-key") !== secret) {
    return new Response(null, { status: 401 });
  }
  const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const source = client.storage.from(sourceBucket);
  const backup = client.storage.from(backupBucket);
  const jakarta = Date.now() + 7 * 60 * 60 * 1000;
  const day = new Date(jakarta).toISOString().slice(0, 10);
  const cutoff = new Date(jakarta - (retention - 1) * 86400000).toISOString().slice(0, 10);
  type Listed = { id: string | null; name: string };
  async function list(folder: string) {
    const result: Listed[] = [];
    for (let offset = 0; ; offset += 100) {
      const page = check(await backup.list(folder, { limit: 100, offset, sortBy: { column: "name", order: "asc" } }));
      result.push(...page);
      if (page.length < 100) return result;
    }
  }
  try {
    const snapshot = check(await client.rpc("team_asset_backup_snapshot")) as Snapshot;
    const files = [...new Set([
      ...snapshot.assets.map((asset) => asset.file_path),
      ...snapshot.versions.flatMap((version) => [version.before_data?.file_path, version.after_data.file_path]),
    ].filter((file): file is string => Boolean(file)))];
    for (const file of files) {
      const destination = `${day}/${file}`;
      const copied = await source.copy(file, destination, { destinationBucket: backupBucket });
      if (copied.error) check(await backup.info(destination));
    }
    check(await backup.upload(`${day}/manifest.json`, JSON.stringify({ ...snapshot, files }), {
      contentType: "application/json", upsert: true,
    }));
    let expiredDays = 0;
    for (const folder of await list("")) {
      if (folder.id || !/^\d{4}-\d{2}-\d{2}$/.test(folder.name) || folder.name >= cutoff) continue;
      const objects = (await list(folder.name)).filter((entry) => entry.id);
      for (let i = 0; i < objects.length; i += 100) {
        check(await backup.remove(objects.slice(i, i + 100).map((object) => `${folder.name}/${object.name}`)));
      }
      expiredDays++;
    }
    return Response.json({ day, assets: snapshot.assets.length, versions: snapshot.versions.length, files: files.length, expiredDays });
  } catch (error) {
    console.error("team-asset-backup failed", error);
    return Response.json({ error: "Cadangan aset gagal." }, { status: 500 });
  }
});
