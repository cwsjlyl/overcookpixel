# 🍳 OVERPIXEL! 2 — 紅藍雙廚對決 (HD-2D 連線對戰廚房)

致敬《Overcooked! 2》的家用主機級 2D 俯視角（Top-down 3/4）雙人／四人連線對戰廚房 HTML5 遊戲。採用 **Phaser 3 (WebGL Light2D)** 動態光影渲染、**Nearest-Neighbor 像素銳利化管線**、**Web Audio API 程序化復古音效**，以及 **Supabase Realtime (Presence + 20Hz Broadcast)** 多人連線架構。

---

## ✨ 專案架構（模組化前端設計）

```text
overcookpixel/
├── index.html          # 語意化主頁面（含 SEO/OpenGraph、CDN 預連線、遊戲大廳、HUD 與行動端觸控面板）
├── css/
│   └── style.css       # 響應式版面（RWD）、像素完美渲染與 HD-2D 暖光暈影後製濾鏡
├── js/
│   ├── audio.js        # Web Audio API 程序化復古主機音效合成器
│   ├── assets.js       # 實機像素圖集自動裁切、1/4 最近鄰銳利化、#FF00FF 去背與高精度程序化 Fallback
│   ├── network.js      # Supabase Realtime v2（Host-Authoritative 房主權威裁決 + 20Hz Lerp 同步）
│   └── game.js         # Phaser 3 對稱雙廚房場景、Light2D 光照、粒子系統、AI 陪練與手把/觸控操作
└── sprites/            # 外部 32-bit 像素美術圖集存放目錄（見下方替換說明）
    └── README.md
```

---

## 🎨 放入你的 4 張像素美術圖集（自動去背與格線銳利化）

將你的 4 張 PNG 像素圖檔放入 `sprites/` 資料夾並依下列檔名命名，遊戲啟動時會**自動偵測載入**、執行 **1/4 最近鄰插值（消除 AI 高解析假像素毛邊）** 並自動將 `#FF00FF` 洋紅底色與深紫格線去背：

| 目標檔案路徑 | 對應素材內容 | 建議規格 |
|---|---|---|
| `sprites/chef.png` | 廚師角色 8×8 Sprite Sheet（4 方向待機、行走、舉手搬運、切菜動作） | 1024×1024 或 256×256 PNG |
| `sprites/tileset.png` | 廚房工作台與設備組（切菜台、雙爐頭平底鍋、洗碗槽、碗碟架、4 款食材箱、輸送帶、垃圾桶） | 1408×768 或 352×192 PNG |
| `sprites/map.png` | 對稱紅藍雙廚房場景底圖（左側暖紅磚廚房、右側冷石板廚房、中央出餐木牆與雙壁爐） | 1376×768 或 344×192 PNG |
| `sprites/items.png` | 食材與料理狀態圖示（蕃茄、牛排生/熟/焦、生菜、麵包、乾淨/髒碟、漢堡成品、濃湯、滅火器） | 1408×768 或 352×192 PNG |

> 💡 **免伺服器即時預覽技巧**：若尚未放入 `sprites/` 圖檔，遊戲會自動啟用內建 32-bit 程序化像素貼圖確保零破圖；你也可以直接在大廳點擊 **「📂 載入本機像素圖集」** 即時匯入這 4 張 PNG 預覽高清實機畫質！

---

## 🎮 操作說明

- **紅隊 P1（鍵盤）**：`WASD` 移動 ｜ `Space` 拿放/組合 ｜ `E` 長按切菜/洗碗、短按投擲/滅火 ｜ `Left Shift` 衝刺推擠
- **藍隊 P2（鍵盤）**：`方向鍵` 移動 ｜ `Enter` 拿放/組合 ｜ `.` 切菜/洗碗/投擲/滅火 ｜ `Right Shift` 衝刺推擠
- **遊戲手把（Gamepad API）**：左類比搖桿移動 ｜ `A` 拿放 ｜ `X` 互動/切菜/投擲 ｜ `B` 衝刺
- **行動裝置（手機／平板 RWD）**：自動顯示虛擬方向鍵與「拿放／互動／衝刺」觸控按鈕

---

## 🌐 部署與連線

1. 開啟 GitHub Repository **Settings → Pages**，將 Source 設為 `main` 分支即可透過 GitHub Pages 直接遊玩。
2. 多人連線時於遊戲大廳填入 `SUPABASE_URL` 與 `SUPABASE_ANON_KEY` 並輸入相同 4 位數房號即可跨裝置對戰；留空則自動進入**單機雙人／AI 主廚陪練模式**。
