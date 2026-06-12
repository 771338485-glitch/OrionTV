import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  Pressable,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { useDanmakuStore } from "@/stores/danmakuStore";
import type { DanmakuAnime, DanmakuEpisode } from "@/services/danmaku";

interface Props {
  visible: boolean;
  onClose: () => void;
  videoTitle: string;
  episodeIndex: number;
}

const FONT_SIZES = [16, 18, 20, 22, 24, 28, 32];
const SPEEDS = [
  { label: "慢", value: 12 },
  { label: "中", value: 8 },
  { label: "快", value: 5 },
];
const OPACITIES = [0.3, 0.5, 0.7, 0.8, 1.0];

export const DanmakuSettingsModal: React.FC<Props> = ({
  visible,
  onClose,
  videoTitle,
  episodeIndex,
}) => {
  const {
    settings,
    saveSettings,
    comments,
    selectedAnime,
    selectedEpisode,
    availableAnimes,
    availableEpisodes,
    isSearching,
    isLoadingComments,
    error,
    searchByTitle,
    selectAnime,
    selectEpisode,
    autoMatch,
  } = useDanmakuStore();

  const [tab, setTab] = useState<"settings" | "search">("settings");
  const [searchText, setSearchText] = useState(videoTitle);

  const handleSearch = useCallback(() => {
    if (searchText.trim()) {
      searchByTitle(searchText.trim());
    }
  }, [searchText, searchByTitle]);

  const handleAutoMatch = useCallback(() => {
    autoMatch(videoTitle, episodeIndex);
  }, [videoTitle, episodeIndex, autoMatch]);

  const handleSelectEpisode = useCallback(
    (ep: DanmakuEpisode) => {
      selectEpisode(ep);
    },
    [selectEpisode]
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.panel}>
          {/* Tab bar */}
          <View style={styles.tabBar}>
            <Pressable
              onPress={() => setTab("settings")}
              style={[styles.tab, tab === "settings" && styles.tabActive]}
            >
              <Text
                style={[
                  styles.tabText,
                  tab === "settings" && styles.tabTextActive,
                ]}
              >
                设置
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTab("search")}
              style={[styles.tab, tab === "search" && styles.tabActive]}
            >
              <Text
                style={[
                  styles.tabText,
                  tab === "search" && styles.tabTextActive,
                ]}
              >
                搜索弹幕
              </Text>
            </Pressable>
          </View>

          <ScrollView style={styles.content}>
            {tab === "settings" ? (
              <>
                {/* Toggle */}
                <SettingRow label="弹幕开关">
                  <Pressable
                    onPress={() =>
                      saveSettings({ enabled: !settings.enabled })
                    }
                    style={[
                      styles.toggleBtn,
                      settings.enabled && styles.toggleBtnOn,
                    ]}
                  >
                    <Text style={styles.toggleText}>
                      {settings.enabled ? "开" : "关"}
                    </Text>
                  </Pressable>
                </SettingRow>

                {/* Font size */}
                <SettingRow label="字号">
                  <View style={styles.optionRow}>
                    {FONT_SIZES.map((s) => (
                      <Pressable
                        key={s}
                        onPress={() => saveSettings({ fontSize: s })}
                        style={[
                          styles.optionBtn,
                          settings.fontSize === s && styles.optionBtnActive,
                        ]}
                      >
                        <Text style={styles.optionText}>{s}</Text>
                      </Pressable>
                    ))}
                  </View>
                </SettingRow>

                {/* Speed */}
                <SettingRow label="速度">
                  <View style={styles.optionRow}>
                    {SPEEDS.map((sp) => (
                      <Pressable
                        key={sp.value}
                        onPress={() => saveSettings({ speed: sp.value })}
                        style={[
                          styles.optionBtn,
                          settings.speed === sp.value &&
                            styles.optionBtnActive,
                        ]}
                      >
                        <Text style={styles.optionText}>{sp.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                </SettingRow>

                {/* Opacity */}
                <SettingRow label="透明度">
                  <View style={styles.optionRow}>
                    {OPACITIES.map((o) => (
                      <Pressable
                        key={o}
                        onPress={() => saveSettings({ opacity: o })}
                        style={[
                          styles.optionBtn,
                          settings.opacity === o && styles.optionBtnActive,
                        ]}
                      >
                        <Text style={styles.optionText}>
                          {Math.round(o * 100)}%
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </SettingRow>

                {/* Current status */}
                <View style={styles.statusBox}>
                  <Text style={styles.statusText}>
                    {selectedAnime
                      ? `弹幕源: ${selectedAnime.animeTitle}`
                      : "未选择弹幕源"}
                    {selectedEpisode
                      ? ` - ${selectedEpisode.episodeTitle}`
                      : ""}
                  </Text>
                  <Text style={styles.statusText}>
                    已加载 {comments.length} 条弹幕
                  </Text>
                </View>
              </>
            ) : (
              <>
                {/* Auto match button */}
                <Pressable
                  onPress={handleAutoMatch}
                  style={styles.autoMatchBtn}
                  disabled={isSearching}
                >
                  <Text style={styles.autoMatchText}>
                    {isSearching ? "匹配中..." : "自动匹配当前视频"}
                  </Text>
                </Pressable>

                {/* Search input */}
                <View style={styles.searchRow}>
                  <TextInput
                    style={styles.searchInput}
                    value={searchText}
                    onChangeText={setSearchText}
                    placeholder="输入番剧名称..."
                    placeholderTextColor="#666"
                    onSubmitEditing={handleSearch}
                  />
                  <Pressable onPress={handleSearch} style={styles.searchBtn}>
                    <Text style={styles.searchBtnText}>搜索</Text>
                  </Pressable>
                </View>

                {isSearching && (
                  <ActivityIndicator
                    color="#fff"
                    style={{ marginTop: 16 }}
                  />
                )}

                {error && (
                  <Text style={styles.errorText}>{error}</Text>
                )}

                {/* Anime list */}
                {availableAnimes.length > 0 && (
                  <>
                    <Text style={styles.sectionTitle}>搜索结果</Text>
                    {availableAnimes.map((anime) => (
                      <Pressable
                        key={anime.animeId}
                        onPress={() => selectAnime(anime)}
                        style={[
                          styles.animeItem,
                          selectedAnime?.animeId === anime.animeId &&
                            styles.animeItemActive,
                        ]}
                      >
                        <Text style={styles.animeTitle}>
                          {anime.animeTitle}
                        </Text>
                        <Text style={styles.animeSub}>
                          {anime.typeDescription} · {anime.episodeCount ?? "?"} 集
                        </Text>
                      </Pressable>
                    ))}
                  </>
                )}

                {/* Episode list */}
                {availableEpisodes.length > 0 && (
                  <>
                    <Text style={styles.sectionTitle}>选择剧集</Text>
                    <View style={styles.episodeGrid}>
                      {availableEpisodes.map((ep) => (
                        <Pressable
                          key={ep.episodeId}
                          onPress={() => handleSelectEpisode(ep)}
                          style={[
                            styles.episodeBtn,
                            selectedEpisode?.episodeId ===
                              ep.episodeId && styles.episodeBtnActive,
                          ]}
                        >
                          <Text style={styles.episodeText}>
                            {ep.episodeTitle}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </>
                )}

                {isLoadingComments && (
                  <ActivityIndicator
                    color="#fff"
                    style={{ marginTop: 16 }}
                  />
                )}
              </>
            )}
          </ScrollView>

          {/* Close */}
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>关闭</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const SettingRow: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <View style={styles.settingRow}>
    <Text style={styles.settingLabel}>{label}</Text>
    {children}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "flex-end",
    backgroundColor: "transparent",
  },
  panel: {
    width: 420,
    height: "100%",
    backgroundColor: "rgba(0, 0, 0, 0.92)",
    paddingTop: 16,
  },
  tabBar: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: "#4FC3F7",
  },
  tabText: {
    color: "#999",
    fontSize: 15,
  },
  tabTextActive: {
    color: "#fff",
    fontWeight: "bold",
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  settingRow: {
    marginBottom: 16,
  },
  settingLabel: {
    color: "#ccc",
    fontSize: 14,
    marginBottom: 8,
  },
  toggleBtn: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: "#333",
    alignSelf: "flex-start",
  },
  toggleBtnOn: {
    backgroundColor: "#4FC3F7",
  },
  toggleText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
  optionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  optionBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: "#333",
  },
  optionBtnActive: {
    backgroundColor: "#4FC3F7",
  },
  optionText: {
    color: "#fff",
    fontSize: 13,
  },
  statusBox: {
    marginTop: 8,
    padding: 12,
    backgroundColor: "#1a1a1a",
    borderRadius: 8,
  },
  statusText: {
    color: "#aaa",
    fontSize: 13,
    marginBottom: 4,
  },
  autoMatchBtn: {
    backgroundColor: "#4FC3F7",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 16,
  },
  autoMatchText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "bold",
  },
  searchRow: {
    flexDirection: "row",
    marginBottom: 16,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    backgroundColor: "#222",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#fff",
    fontSize: 14,
  },
  searchBtn: {
    backgroundColor: "#555",
    paddingHorizontal: 16,
    borderRadius: 8,
    justifyContent: "center",
  },
  searchBtnText: {
    color: "#fff",
    fontSize: 14,
  },
  sectionTitle: {
    color: "#aaa",
    fontSize: 13,
    marginTop: 12,
    marginBottom: 8,
    fontWeight: "bold",
  },
  animeItem: {
    padding: 12,
    backgroundColor: "#222",
    borderRadius: 8,
    marginBottom: 8,
  },
  animeItemActive: {
    backgroundColor: "#1a3a4a",
    borderWidth: 1,
    borderColor: "#4FC3F7",
  },
  animeTitle: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
  animeSub: {
    color: "#888",
    fontSize: 12,
    marginTop: 4,
  },
  episodeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  episodeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#333",
    borderRadius: 6,
  },
  episodeBtnActive: {
    backgroundColor: "#4FC3F7",
  },
  episodeText: {
    color: "#fff",
    fontSize: 13,
  },
  errorText: {
    color: "#FF6B6B",
    fontSize: 13,
    marginTop: 8,
    textAlign: "center",
  },
  closeBtn: {
    padding: 16,
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#333",
  },
  closeBtnText: {
    color: "#aaa",
    fontSize: 15,
  },
});
