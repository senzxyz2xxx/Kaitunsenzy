const iconCache = new Map<number, string>();
const avatarCache = new Map<number, string>();
const assetThumbCache = new Map<string, string>();

export async function getGameIconUrl(placeId: number): Promise<string | null> {
  if (!placeId) return null;
  if (iconCache.has(placeId)) return iconCache.get(placeId)!;

  try {
    const uniRes = await fetch(
      `https://apis.roblox.com/universes/v1/places/${placeId}/universe`,
      { next: { revalidate: 3600 } }
    );
    if (!uniRes.ok) return null;
    const uniData = (await uniRes.json()) as { universeId?: number };
    if (!uniData.universeId) return null;

    const thumbRes = await fetch(
      `https://thumbnails.roblox.com/v1/games/icons?universeIds=${uniData.universeId}&returnPolicy=PlaceHolder&size=150x150&format=Png&isCircular=false`,
      { next: { revalidate: 3600 } }
    );
    if (!thumbRes.ok) return null;
    const thumbData = (await thumbRes.json()) as { data?: Array<{ imageUrl?: string }> };
    const imageUrl = thumbData.data?.[0]?.imageUrl;
    if (imageUrl) {
      iconCache.set(placeId, imageUrl);
      return imageUrl;
    }
  } catch {
    // Ignore transient Roblox API failures
  }
  return null;
}

export async function getAvatarHeadshotUrl(userId: number | null): Promise<string | null> {
  if (!userId) return null;
  if (avatarCache.has(userId)) return avatarCache.get(userId)!;

  try {
    const res = await fetch(
      `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${userId}&size=100x100&format=Png&isCircular=true`,
      { next: { revalidate: 3600 } }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { data?: Array<{ imageUrl?: string }> };
    const imageUrl = data.data?.[0]?.imageUrl;
    if (imageUrl) {
      avatarCache.set(userId, imageUrl);
      return imageUrl;
    }
  } catch {
    // Ignore transient Roblox API failures
  }
  return null;
}

export async function getAssetThumbnails(assetIds: string[]): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  const missing: string[] = [];

  for (const rawId of assetIds) {
    const clean = String(rawId || '').replace(/[^0-9]/g, '');
    if (!clean) continue;
    if (assetThumbCache.has(clean)) {
      result[clean] = assetThumbCache.get(clean)!;
    } else if (!missing.includes(clean)) {
      missing.push(clean);
    }
  }

  if (missing.length === 0) return result;

  try {
    const batch = missing.slice(0, 50);
    const res = await fetch(
      `https://thumbnails.roblox.com/v1/assets?assetIds=${batch.join(',')}&returnPolicy=PlaceHolder&size=150x150&format=Png&isCircular=false`,
      { next: { revalidate: 3600 } }
    );
    if (res.ok) {
      const json = (await res.json()) as {
        data?: Array<{ targetId?: number; imageUrl?: string; state?: string }>;
      };
      for (const item of json.data || []) {
        if (item.targetId && item.imageUrl) {
          const idStr = String(item.targetId);
          assetThumbCache.set(idStr, item.imageUrl);
          result[idStr] = item.imageUrl;
        }
      }
    }
  } catch {
    // Ignore transient errors
  }

  return result;
}
