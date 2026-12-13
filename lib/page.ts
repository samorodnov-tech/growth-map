import { resolve4 } from "node:dns/promises";
import { isIP } from "node:net";
import { get } from "node:https";
import { BlockList } from "node:net";
const blocked = new BlockList();
for (const cidr of [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.0.2.0/24",
  "192.88.99.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "198.51.100.0/24",
  "203.0.113.0/24",
  "224.0.0.0/3",
]) {
  const [ip, bits] = cidr.split("/");
  blocked.addSubnet(ip, +bits);
}
export async function readPage(
  input: string,
  signal: AbortSignal,
  depth = 0,
): Promise<{ html: string; url: string; robots: string }> {
  const u = new URL(input.includes("://") ? input : "https://" + input);
  if (
    u.protocol !== "https:" ||
    u.port ||
    u.password ||
    u.username ||
    isIP(u.hostname) ||
    !/^([a-z0-9-]+\.)+[a-z]{2,63}$/.test(u.hostname) ||
    depth > 3
  )
    throw Error();
  u.hash = "";
  const addresses = await resolve4(u.hostname);
  if (!addresses.length || addresses.some((ip) => blocked.check(ip)))
    throw Error();
  // Pin DNS for direct connections. Cloud preview uses its managed outbound proxy.
  return new Promise((resolve, reject) => {
    const req = get(
      u,
      {
        signal,
        family: 4,
        lookup: (_host, _opts, cb) => cb(null, addresses[0], 4),
        headers: {
          Accept: "text/html",
          "User-Agent": "GrowthMap/1.0 (single page SEO review)",
        },
      },
      (res) => {
        const status = res.statusCode || 0;
        if (
          [301, 302, 303, 307, 308].includes(status) &&
          res.headers.location
        ) {
          res.destroy();
          try {
            resolve(
              readPage(
                new URL(res.headers.location, u).href,
                signal,
                depth + 1,
              ),
            );
          } catch {
            reject(Error());
          }
          return;
        }
        if (
          status !== 200 ||
          !res.headers["content-type"]?.includes("text/html")
        ) {
          res.destroy();
          reject(Error());
          return;
        }
        const chunks: Buffer[] = [];
        let bytes = 0;
        res.on("data", (part) => {
          bytes += part.length;
          if (bytes > 1500000) {
            res.destroy();
            reject(Error());
          } else chunks.push(part);
        });
        res.on("error", reject);
        res.on("end", () =>
          resolve({
            html: Buffer.concat(chunks).toString("utf8"),
            url: u.href,
            robots: String(res.headers["x-robots-tag"] || ""),
          }),
        );
      },
    );
    req.on("error", reject);
  });
}
