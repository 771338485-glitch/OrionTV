import { api } from "./api";
import Logger from "@/utils/Logger";

const logger = Logger.withTag("DanmakuAPI");

// --- Type definitions (compatible with MoonTVPlus / Bilibili format) ---

export interface DanmakuComment {
  p: string; // "time,type,fontSize,color,timestamp,pool,hash,id"
  m: string; // text content
  cid: number;
}

export interface DanmakuAnime {
  animeId: number;
  animeTitle: string;
  type: string;
  typeDescription: string;
  imageUrl?: string;
  episodeCount?: number;
  source: string;
}

export interface DanmakuEpisode {
  episodeId: number;
  episodeTitle: string;
}

export interface DanmakuSearchResponse {
  errorCode: number;
  success: boolean;
  errorMessage: string;
  animes: DanmakuAnime[];
}

export interface DanmakuEpisodesResponse {
  errorCode: number;
  success: boolean;
  errorMessage: string;
  bangumi: {
    bangumiId: string;
    animeTitle: string;
    episodes: DanmakuEpisode[];
  };
}

export interface DanmakuCommentsResponse {
  count: number;
  comments: DanmakuComment[];
}

export interface DanmakuMatchResponse {
  errorCode: number;
  success: boolean;
  errorMessage: string;
  isMatched: boolean;
  matches: {
    episodeId: number;
    animeId: number;
    animeTitle: string;
    episodeTitle: string;
    shift: number;
  }[];
}

export interface ParsedDanmaku {
  text: string;
  time: number;   // seconds
  color: string;   // hex "#RRGGBB"
  mode: number;    // 0=scroll, 1=top, 2=bottom
}

// --- Parsed danmaku format for rendering ---

export function parseDanmaku(comments: DanmakuComment[]): ParsedDanmaku[] {
  return comments.map((c) => {
    const parts = c.p.split(",");
    const time = parseFloat(parts[0]) || 0;
    const type = parseInt(parts[1]) || 1;
    const colorValue = parseInt(parts[3]) || 16777215;
    const color = `#${colorValue.toString(16).padStart(6, "0")}`;

    let mode = 0;
    if (type === 5) mode = 1;
    else if (type === 4) mode = 2;

    return { text: c.m, time, color, mode };
  });
}

// --- API calls (proxied through MoonTVPlus backend) ---

export async function searchDanmaku(
  keyword: string
): Promise<DanmakuSearchResponse> {
  try {
    const url = `/api/danmaku/search?keyword=${encodeURIComponent(keyword)}`;
    const resp = await fetch(`${api.baseURL}${url}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return resp.json();
  } catch (err) {
    logger.error("searchDanmaku failed", err);
    return { errorCode: -1, success: false, errorMessage: String(err), animes: [] };
  }
}

export async function matchDanmaku(
  fileName: string
): Promise<DanmakuMatchResponse> {
  try {
    const resp = await fetch(`${api.baseURL}/api/danmaku/match`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileName }),
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return resp.json();
  } catch (err) {
    logger.error("matchDanmaku failed", err);
    return {
      errorCode: -1, success: false, errorMessage: String(err),
      isMatched: false, matches: [],
    };
  }
}

export async function getDanmakuEpisodes(
  animeId: number
): Promise<DanmakuEpisodesResponse> {
  try {
    const url = `/api/danmaku/episodes?animeId=${animeId}`;
    const resp = await fetch(`${api.baseURL}${url}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return resp.json();
  } catch (err) {
    logger.error("getDanmakuEpisodes failed", err);
    return {
      errorCode: -1, success: false, errorMessage: String(err),
      bangumi: { bangumiId: "", animeTitle: "", episodes: [] },
    };
  }
}

export async function getDanmakuComments(
  episodeId: number
): Promise<ParsedDanmaku[]> {
  try {
    const url = `/api/danmaku/comment?episodeId=${episodeId}`;
    const resp = await fetch(`${api.baseURL}${url}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data: DanmakuCommentsResponse = await resp.json();
    return parseDanmaku(data.comments || []);
  } catch (err) {
    logger.error("getDanmakuComments failed", err);
    return [];
  }
}
