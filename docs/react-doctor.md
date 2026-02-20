# react-doctor 詳細ドキュメント

> **リポジトリ:** https://github.com/millionco/react-doctor
> **作者:** Aiden Bai (millionco)
> **ライセンス:** MIT
> **最新バージョン:** 0.0.28（2026年2月19日リリース）

---

## 概要

react-doctor は **AIコーディングエージェント向けに設計された React コード診断ツール**です。プロジェクト全体をスキャンしてセキュリティ・パフォーマンス・正確性・アーキテクチャの問題を検出し、0〜100の「コード健全性スコア」を算出します。

> "Let coding agents diagnose and fix your React code"

対応する AI ツール: Cursor, Claude Code, Amp Code, Codex, Gemini CLI, OpenCode, Windsurf, Antigravity

---

## インストール・実行

```bash
# npx で直接実行（インストール不要・推奨）
npx -y react-doctor@latest .

# npm でグローバルインストール
npm install -g react-doctor

# Node.js API として使用する場合
npm install react-doctor
```

---

## CLI 使い方

### 基本コマンド

```bash
# プロジェクトルートをスキャン
npx -y react-doctor@latest .

# 詳細表示（ファイル名・行番号付き）
npx -y react-doctor@latest . --verbose

# スコアのみ出力
npx -y react-doctor@latest . --score

# 差分スキャン（mainブランチからの変更ファイルのみ）
npx -y react-doctor@latest . --diff main

# 自動修正（Ami連携）
npx -y react-doctor@latest . --fix
```

### CLIフラグ一覧

| フラグ | 説明 |
|---|---|
| `--no-lint` | リントチェックをスキップ |
| `--no-dead-code` | デッドコード検出をスキップ |
| `--verbose` | ファイルと行番号の詳細表示 |
| `--score` | スコアのみ出力 |
| `-y, --yes` | プロンプトをスキップし全ワークスペースプロジェクトをスキャン |
| `--project <name>` | ワークスペースプロジェクトを選択（複数指定可） |
| `--diff [base]` | ベースブランチとの差分ファイルのみスキャン |
| `--offline` | テレメトリをスキップ |
| `--no-ami` | Ami関連プロンプトをスキップ |
| `--fix` | Ami を開いて自動修正 |
| `-v, --version` | バージョン表示 |

### サブコマンド

| サブコマンド | 説明 |
|---|---|
| `fix [directory]` | Amiを開いて自動修正 |
| `install-ami [directory]` | Amiをインストールして自動修正開始 |

---

## Node.js API

```javascript
import { diagnose } from "react-doctor/api";

// 基本的な使用
const result = await diagnose("./path/to/project");
console.log(result.score);        // { score: 82, label: "Good" } または null
console.log(result.diagnostics);  // Diagnostic オブジェクトの配列
console.log(result.project);      // フレームワーク・Reactバージョンなど

// オプション付き
const result = await diagnose(".", {
  lint: true,       // リントチェック実行（デフォルト: true）
  deadCode: true,   // デッドコード検出実行（デフォルト: true）
});
```

### DiagnoseResult 型

```typescript
type DiagnoseResult = {
  diagnostics: Diagnostic[];
  score: ScoreResult | null;
  project: ProjectInfo;
  elapsedMilliseconds: number;
};

type Diagnostic = {
  filePath: string;
  plugin: string;
  rule: string;
  severity: "error" | "warning";
  message: string;
  // ...
};

type ProjectInfo = {
  root: string;
  name: string;
  reactVersion: string;
  framework: Framework;     // "nextjs" | "vite" | "cra" | "remix" | "gatsby" | "unknown"
  hasTypeScript: boolean;
  hasReactCompiler: boolean;
  // ...
};
```

### Node.js API 使用例

```javascript
import { diagnose } from "react-doctor/api";

const result = await diagnose("./my-react-project");

// スコアの確認
if (result.score) {
  console.log(`Health Score: ${result.score.score}/100`);
  console.log(`Label: ${result.score.label}`);
}

// 診断結果の処理
for (const diagnostic of result.diagnostics) {
  console.log(`${diagnostic.plugin}/${diagnostic.rule}: ${diagnostic.message}`);
  console.log(`  File: ${diagnostic.filePath}`);
  console.log(`  Severity: ${diagnostic.severity}`);
}

// プロジェクト情報
console.log(`Framework: ${result.project.framework}`);
console.log(`React Version: ${result.project.reactVersion}`);
console.log(`TypeScript: ${result.project.hasTypeScript}`);
console.log(`Elapsed: ${result.elapsedMilliseconds}ms`);

// リントのみ / デッドコードのみ
const lintOnly = await diagnose(".", { lint: true, deadCode: false });
const deadCodeOnly = await diagnose(".", { lint: false, deadCode: true });
```

---

## ESLint プラグイン

```javascript
import { plugin } from "react-doctor/plugin";
```

---

## 設定ファイル

`react-doctor.config.json` をプロジェクトルートに配置するか、`package.json` の `"reactDoctor"` キーで設定します（設定ファイルが優先）。

### react-doctor.config.json

```json
{
  "ignore": {
    "rules": [
      "react/no-danger",
      "jsx-a11y/no-autofocus",
      "knip/exports",
      "knip/types"
    ],
    "files": [
      "src/generated/**",
      "src/legacy/**",
      "**/*.test.tsx"
    ]
  }
}
```

### package.json 内での設定

```json
{
  "name": "my-react-app",
  "reactDoctor": {
    "ignore": {
      "rules": ["react/no-danger"],
      "files": ["src/generated/**"]
    }
  }
}
```

---

## スコアリングシステム

| スコア | ラベル | 意味 |
|---|---|---|
| 75〜100 | Great | 優秀 |
| 50〜74 | Needs work | 改善が必要 |
| 0〜49 | Critical | 重大な問題あり |

スコア計算の内部定数:

| 定数 | 値 | 説明 |
|---|---|---|
| `ERROR_RULE_PENALTY` | 1.5 | エラーペナルティ係数 |
| `WARNING_RULE_PENALTY` | 0.75 | 警告ペナルティ係数 |
| `ERROR_ESTIMATED_FIX_RATE` | 0.85 | エラー修正率見積もり |
| `WARNING_ESTIMATED_FIX_RATE` | 0.8 | 警告修正率見積もり |

---

## 主な機能

### 1. スマート設定検出

- フレームワーク自動判定: Next.js, Vite, Remix, Gatsby, CRA, unknown
- React バージョン検出
- React Compiler の有無を検出
- TypeScript / JavaScript を自動識別
- モノレポ対応

### 2. 並列2パス分析

- **Lint チェック:** [Oxlint](https://oxc.rs/docs/guide/usage/linter) (Rust ベース) を使用した 60+ ルール検査
- **デッドコード検出:** [Knip](https://knip.dev/) を使用した未使用ファイル・エクスポート・型・重複の検出

### 3. GitHub Actions 対応

[GitHub Marketplace - React Doctor Action](https://github.com/marketplace/actions/react-doctor) から利用可能。

### 4. AI コーディングエージェント向けスキル

47以上の React ベストプラクティスルールを AI エージェントに学習させるスキルを提供。

```bash
# スキルのインストール
curl -fsSL https://react.doctor/install-skill.sh | bash

# または Tessl CLI でインストール
npx tessl i github:millionco/react-doctor --skill react-doctor
```

---

## ルール一覧

### 状態管理とエフェクト（state-and-effects）

| ルール名 | 重要度 | 説明 |
|---|---|---|
| `noDerivedStateEffect` | error | useEffect 内で派生状態を設定することを禁止 |
| `noFetchInEffect` | warning | useEffect 内での fetch() を禁止（react-query/SWR 推奨） |
| `noCascadingSetState` | warning | 連鎖的な setState 呼び出しを検出 |
| `noEffectEventHandler` | warning | useEffect をイベントハンドラとして使用するパターンを禁止 |
| `noDerivedUseState` | warning | props から直接初期化する useState を検出 |
| `preferUseReducer` | warning | 複数の関連 useState を useReducer で管理することを推奨 |
| `rerenderDependencies` | warning | 依存配列内のオブジェクト/配列リテラルを警告 |

### パフォーマンス（performance）

| ルール名 | 重要度 | 説明 |
|---|---|---|
| `noInlinePropOnMemoComponent` | warning | memo() コンポーネントへのインライン関数・オブジェクト参照を禁止 |
| `noUsememoSimpleExpression` | warning | 単純な式への useMemo 使用を警告 |
| `noLayoutPropertyAnimation` | warning | レイアウトプロパティのアニメーションを禁止（transform 推奨） |
| `noTransitionAll` | warning | `transition: all` の使用を警告 |
| `noLargeAnimatedBlur` | warning | 大きな blur 値のアニメーションを警告 |
| `noScaleFromZero` | warning | scale: 0 からのアニメーションを警告 |
| `noPermanentWillChange` | warning | 常時 `will-change` を警告 |
| `rerenderMemoWithDefaultValue` | warning | 空オブジェクト・配列をデフォルト値とする場合を検出 |
| `renderingAnimateSvgWrapper` | warning | SVG 要素への直接アニメーションを警告 |
| `renderingUsetransitionLoading` | warning | 非同期操作での useTransition 使用を提案 |
| `renderingHydrationNoFlicker` | warning | マウント時の useEffect(setState, []) によるフラッシュを警告 |

### アーキテクチャ（architecture）

| ルール名 | 重要度 | 説明 |
|---|---|---|
| `noGenericHandlerNames` | warning | `handleClick` のような汎用ハンドラ名を警告 |
| `noGiantComponent` | warning | 閾値を超えた行数のコンポーネントを検出 |
| `noRenderInRender` | error | JSX 内のインライン render 関数を検出 |
| `noNestedComponentDefinition` | error | 親コンポーネント内でのコンポーネント定義を禁止 |

### バンドルサイズ（bundle-size）

| ルール名 | 重要度 | 説明 |
|---|---|---|
| `noBarrelImport` | warning | バレルファイル（index）からのインポートを禁止 |
| `noFullLodashImport` | error | lodash/lodash-es の全体インポートを禁止 |
| `noMoment` | warning | moment.js（300KB超）の使用を警告（date-fns/dayjs 推奨） |
| `preferDynamicImport` | warning | 重いライブラリの静的インポートを React.lazy() 推奨 |
| `noUndeferredThirdParty` | warning | defer/async なしの script タグを警告 |

### セキュリティ（security）

| ルール名 | 重要度 | 説明 |
|---|---|---|
| `noEval` | error | eval()、setTimeout/setInterval 文字列、new Function() を禁止 |
| `noSecretsInClientCode` | error | クライアントコードへのシークレットのハードコードを検出 |

### 正確性（correctness）

| ルール名 | 重要度 | 説明 |
|---|---|---|
| `noArrayIndexAsKey` | warning | 配列インデックスを key として使用することを禁止 |
| `noPreventDefault` | warning | フォーム/リンクでの preventDefault() を警告 |
| `renderingConditionalRender` | warning | 条件付きレンダリングで `.length` を直接使用することを警告 |

### JavaScript パフォーマンス（js-performance）

| ルール名 | 重要度 | 説明 |
|---|---|---|
| `jsCombineIterations` | warning | 連続した `.map().filter()` を単一ループへ統合を提案 |
| `jsTosortedImmutable` | warning | `[...arr].sort()` を ES2023 の `.toSorted()` 推奨 |
| `jsHoistRegexp` | warning | ループ内の `new RegExp()` 生成を検出 |
| `jsMinMaxLoop` | warning | `array.sort()[0]` での min/max 取得を `Math.min()/max()` 推奨 |
| `jsSetMapLookups` | warning | ループ内の `array.includes()` を Set への変換（O(1)）推奨 |
| `jsBatchDomCss` | warning | 連続した style 割り当てを cssText/classList 推奨 |
| `jsIndexMaps` | warning | ループ内の `array.find()/findIndex()` を Map ビルドへ推奨 |
| `jsCacheStorage` | warning | localStorage/sessionStorage の重複呼び出しを検出 |
| `jsEarlyExit` | warning | 深いネストを早期リターンに変換を提案 |
| `asyncParallel` | warning | 独立した await 文を `Promise.all()` で並列化推奨 |

### Next.js（nextjs）

| ルール名 | 重要度 | 説明 |
|---|---|---|
| `nextjsNoImgElement` | error | `<img>` 禁止、`next/image` 推奨 |
| `nextjsAsyncClientComponent` | error | クライアントコンポーネントでの async 禁止 |
| `nextjsNoAElement` | warning | 内部リンクの `<a>` 禁止、`next/link` 推奨 |
| `nextjsNoUseSearchParamsWithoutSuspense` | error | Suspense なしの `useSearchParams()` 禁止 |
| `nextjsNoClientFetchForServerData` | warning | ページ/レイアウトでの useEffect+fetch 禁止 |
| `nextjsMissingMetadata` | warning | メタデータエクスポートの欠落を検出 |
| `nextjsNoClientSideRedirect` | warning | useEffect 内の router.push 等を禁止 |
| `nextjsNoRedirectInTryCatch` | error | try-catch 内の redirect() 禁止 |
| `nextjsImageMissingSizes` | warning | fill プロパティ付き Image の sizes 属性欠落を検出 |
| `nextjsNoNativeScript` | warning | ネイティブ `<script>` 禁止、`next/script` 推奨 |
| `nextjsInlineScriptMissingId` | warning | インライン `<Script>` の id 欠落を検出 |
| `nextjsNoFontLink` | warning | `<link>` での GoogleFonts 読み込み禁止 |
| `nextjsNoCssLink` | warning | `<link>` での CSS 読み込み禁止 |
| `nextjsNoPolyfillScript` | warning | ポリフィル CDN 使用禁止 |

### React Native（react-native）

| ルール名 | 重要度 | 説明 |
|---|---|---|
| `rnNoRawText` | error | Text 外の Raw テキスト（クラッシュ原因）を検出 |
| `rnNoDeprecatedModules` | error | 廃止モジュールのインポートを検出 |
| `rnNoLegacyExpoPackages` | warning | 廃止 Expo パッケージを検出 |
| `rnNoDimensionsGet` | warning | `Dimensions.get()` を警告（useWindowDimensions 推奨） |
| `rnNoInlineFlatlistRenderitem` | warning | FlatList のインライン renderItem を検出 |
| `rnNoLegacyShadowStyles` | warning | レガシー shadow スタイルを検出 |
| `rnPreferReanimated` | warning | react-native Animated を警告（react-native-reanimated 推奨） |
| `rnNoSingleElementStyleArray` | warning | 単一要素のスタイル配列を検出 |

### サーバー（server）

| ルール名 | 重要度 | 説明 |
|---|---|---|
| `serverAuthActions` | error | サーバーアクション内の認証チェック欠落を検出 |
| `serverAfterNonblocking` | warning | サーバーアクション内の console/analytics に after() 使用を推奨 |

### クライアント（client）

| ルール名 | 重要度 | 説明 |
|---|---|---|
| `clientPassiveEventListeners` | warning | スクロール系イベントへの `{ passive: true }` 欠落を検出 |

---

## Oxlint で設定される外部ルール

### React ルール（13個）

- `react/rules-of-hooks`
- `react/no-direct-mutation-state`
- `react/jsx-no-duplicate-props`
- `react/jsx-key`
- `react/no-children-prop`
- `react/no-danger`
- `react/jsx-no-script-url`
- `react/no-render-return-value`
- `react/no-string-refs`
- `react/no-is-mounted`
- `react/require-render-return`
- `react/no-unknown-property`

### アクセシビリティルール（15個）

- `jsx-a11y/alt-text`
- `jsx-a11y/anchor-is-valid`
- `jsx-a11y/click-events-have-key-events`
- `jsx-a11y/no-static-element-interactions`
- `jsx-a11y/no-noninteractive-element-interactions`
- `jsx-a11y/role-has-required-aria-props`
- `jsx-a11y/no-autofocus`
- `jsx-a11y/heading-has-content`
- `jsx-a11y/html-has-lang`
- `jsx-a11y/no-redundant-roles`
- `jsx-a11y/scope`
- `jsx-a11y/tabindex-no-positive`
- `jsx-a11y/label-has-associated-control`
- `jsx-a11y/no-distracting-elements`
- `jsx-a11y/iframe-has-title`

### React Compiler ルール（React Compiler 未使用時に有効な16個）

- `react-hooks-js/set-state-in-render`
- `react-hooks-js/immutability`
- `react-hooks-js/refs`
- `react-hooks-js/purity`
- `react-hooks-js/hooks`
- `react-hooks-js/set-state-in-effect`
- その他10個

---

## 依存関係

| パッケージ | バージョン | 役割 |
|---|---|---|
| `commander` | ^14.0.3 | CLI フレームワーク |
| `eslint-plugin-react-hooks` | ^7.0.1 | React Hooks リンター |
| `knip` | ^5.83.1 | 未使用ファイル・エクスポート検出 |
| `ora` | ^9.3.0 | スピナー表示 |
| `oxlint` | ^1.47.0 | Rust ベース高速リンター |
| `picocolors` | ^1.1.1 | ターミナルカラー出力 |
| `prompts` | ^2.4.2 | インタラクティブプロンプト |
| `typescript` | >=5.0.4 <7 | 型チェック |

---

## ソースディレクトリ構成

```
packages/react-doctor/src/
├── cli.ts                  # CLI エントリーポイント
├── constants.ts            # 定数定義
├── index.ts                # Node.js API エントリーポイント
├── knip.d.ts               # Knip 型定義
├── oxlint-config.ts        # Oxlint 設定生成
├── scan.ts                 # スキャン機能の実装
├── types.ts                # 型定義（23個の型・インターフェース）
├── plugin/                 # ESLint プラグイン
│   ├── constants.ts
│   ├── helpers.ts
│   ├── index.ts
│   ├── types.ts
│   └── rules/
│       ├── architecture.ts
│       ├── bundle-size.ts
│       ├── client.ts
│       ├── correctness.ts
│       ├── js-performance.ts
│       ├── nextjs.ts
│       ├── performance.ts
│       ├── react-native.ts
│       ├── security.ts
│       ├── server.ts
│       └── state-and-effects.ts
└── utils/                  # 28個のユーティリティファイル
    ├── calculate-score.ts
    ├── colorize-by-score.ts
    ├── combine-diagnostics.ts
    ├── discover-project.ts
    ├── run-knip.ts
    ├── run-oxlint.ts
    └── ...（他22ファイル）
```

---

## CI/CD での活用例

### GitHub Actions

```yaml
- name: React Doctor
  uses: millionco/react-doctor@v1
```

### package.json scripts

```json
{
  "scripts": {
    "diagnose": "react-doctor . --offline",
    "diagnose:ci": "react-doctor . -y --score --offline",
    "diagnose:diff": "react-doctor . --diff main --offline"
  }
}
```

---

## リポジトリ情報

| 項目 | 情報 |
|---|---|
| GitHub スター数 | 約 2,730 |
| フォーク数 | 74 |
| コントリビューター数 | 7人 |
| 総リリース数 | 28 |
| ライセンス | MIT |

### バージョン主要履歴

| バージョン | 変更内容 |
|---|---|
| 0.0.28 | 最新リリース（2026年2月19日） |
| 0.0.21 | `--offline` フラグ追加 |
| 0.0.15 | Node.js API エクスポート追加 |
| 0.0.13 | スキル機能の修正 |
| 0.0.8 | react-doctor コア機能実装 |
| 0.0.5 | スコア機能追加 |
| 0.0.1 | 初期リリース |

---

## 参考リンク

- [GitHub - millionco/react-doctor](https://github.com/millionco/react-doctor)
- [npm - react-doctor](https://www.npmjs.com/package/react-doctor)
- [GitHub Marketplace - React Doctor Action](https://github.com/marketplace/actions/react-doctor)
- [Tessl Registry - react-doctor スキル](https://tessl.io/registry/skills/github/millionco/react-doctor/react-doctor)
