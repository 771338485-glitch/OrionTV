import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ParsedDanmaku,
  DanmakuAnime,
  DanmakuEpisode,
  searchDanmaku,
  getDanmakuEpisodes,
  getDanmakuComments,
} from "@/services/danmaku";
import Logger from "@/utils/Logger";

const logger = Logger.withTag("DanmakuStore");

const SETTINGS_KEY = "danmaku_settings";

export interface DanmakuSettings {
  enabled: boolean;
  opacity: number;      // 0-1
  fontSize: number;     // default 22
  speed: number;        // seconds to cross screen, default 8
  maxVisible: number;   // max simultaneous lines, default 30
}

const DEFAULT_SETTINGS: DanmakuSettings = {
  enabled: true,
  opacity: 0.8,
  fontSize: 22,
  speed: 8,
  maxVisible: 30,
};

interface DanmakuState {
  // data
  comments: ParsedDanmaku[];
  // selection
  selectedAnime: DanmakuAnime | null;
  selectedEpisode: DanmakuEpisode | null;
  availableAnimes: DanmakuAnime[];
  availableEpisodes: DanmakuEpisode[];
  // settings
  settings: DanmakuSettings;
  // loading states
  isSearching: boolean;
  isLoadingComments: boolean;
  // error
  error: string | null;

  // actions
  loadSettings: () => Promise<void>;
  saveSettings: (patch: Partial<DanmakuSettings>) => Promise<void>;
  searchByTitle: (title: string) => Promise<void>;
  selectAnime: (anime: DanmakuAnime) => Promise<void>;
  selectEpisode: (episode: DanmakuEpisode) => Promise<void>;
  autoMatch: (title: string, episodeIndex: number) => Promise<void>;
  clear: () => void;
}

export const useDanmakuStore = create<DanmakuState>((set, get) => ({
  comments: [],
  selectedAnime: null,
  selectedEpisode: null,
  availableAnimes: [],
  availableEpisodes: [],
  settings: DEFAULT_SETTINGS,
  isSearching: false,
  isLoadingComments: false,
  error: null,

  loadSettings: async () => {
    try {
      const raw = await AsyncStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        set({ settings: { ...DEFAULT_SETTINGS, ...saved } });
      }
    } catch (err) {
      logger.error("loadSettings failed", err);
    }
  },

  saveSettings: async (patch) => {
    const newSettings = { ...get().settings, ...patch };
    set({ settings: newSettings });
    try {
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
    } catch (err) {
      logger.error("saveSettings failed", err);
    }
  },

  searchByTitle: async (title) => {
    set({ isSearching: true, error: null });
    try {
      const resp = await searchDanmaku(title);
      if (resp.success && resp.animes.length > 0) {
        set({ availableAnimes: resp.animes });
      } else {
        set({ availableAnimes: [], error: resp.errorMessage || "未找到弹幕源" });
      }
    } catch (err) {
      set({ error: String(err) });
    } finally {
      set({ isSearching: false });
    }
  },

  selectAnime: async (anime) => {
    set({ selectedAnime: anime, isLoadingComments: true, error: null });
    try {
      const resp = await getDanmakuEpisodes(anime.animeId);
      if (resp.success) {
        set({ availableEpisodes: resp.bangumi.episodes });
      } else {
        set({ availableEpisodes: [], error: resp.errorMessage });
      }
    } catch (err) {
      set({ error: String(err) });
    } finally {
      set({ isLoadingComments: false });
    }
  },

  selectEpisode: async (episode) => {
    set({ selectedEpisode: episode, isLoadingComments: true, error: null });
    try {
      const comments = await getDanmakuComments(episode.episodeId);
      set({ comments });
      logger.info(`Loaded ${comments.length} danmaku for episode ${episode.episodeTitle}`);
    } catch (err) {
      set({ error: String(err) });
    } finally {
      set({ isLoadingComments: false });
    }
  },

  // Auto-match: search by title, pick first anime and matching episode
  autoMatch: async (title, episodeIndex) => {
    set({ isSearching: true, error: null, comments: [] });
    try {
      const resp = await searchDanmaku(title);
      if (!resp.success || resp.animes.length === 0) {
        set({ isSearching: false });
        return;
      }

      const anime = resp.animes[0];
      set({ availableAnimes: resp.animes, selectedAnime: anime });

      const epResp = await getDanmakuEpisodes(anime.animeId);
      if (!epResp.success || epResp.bangumi.episodes.length === 0) {
        set({ isSearching: false });
        return;
      }

      const episodes = epResp.bangumi.episodes;
      set({ availableEpisodes: episodes });

      // Pick episode: try matching index, fallback to first
      const target = episodes[episodeIndex] || episodes[0];
      set({ selectedEpisode: target });

      const comments = await getDanmakuComments(target.episodeId);
      set({ comments });
      logger.info(`Auto-matched: ${anime.animeTitle} - ${target.episodeTitle}, ${comments.length} comments`);
    } catch (err) {
      logger.error("autoMatch failed", err);
      set({ error: String(err) });
    } finally {
      set({ isSearching: false });
    }
  },

  clear: () => {
    set({
      comments: [],
      selectedAnime: null,
      selectedEpisode: null,
      availableAnimes: [],
      availableEpisodes: [],
      error: null,
    });
  },
}));
