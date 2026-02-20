# demo-react-doctor

[react-doctor](https://github.com/millionco/react-doctor) の動作検証デモプロジェクトです。

react-doctor は React コードのセキュリティ・パフォーマンス・正確性・アーキテクチャの問題を静的解析で検出し、0〜100 のコード健全性スコアを算出するツールです。

---

## 技術スタック

| | |
|---|---|
| **Framework** | React 19 + Vite |
| **Language** | TypeScript |
| **Package Manager** | pnpm |
| **React Compiler** | 有効 |
| **Code Analyzer** | react-doctor 0.0.28 |

---

## セットアップ

```bash
pnpm install
pnpm dev
```

---

## コマンド

```bash
# 開発サーバー起動
pnpm dev

# ビルド
pnpm build

# react-doctor で診断（main との差分）
pnpm diagnose
```

`pnpm diagnose` は `--verbose` で全ルール違反を表示します。CI 向けには `--diff main` で差分のみスキャンする設定も利用できます。

---

## プロジェクト構成

```
.
├── src/
│   ├── bad-examples/          # ルール違反の意図的な Bad Code（検証用）
│   │   ├── BadStateEffects.tsx    — noFetchInEffect / noCascadingSetState など
│   │   ├── BadArchitecture.tsx    — noNestedComponentDefinition など
│   │   ├── BadSecurity.tsx        — noEval / noSecretsInClientCode
│   │   ├── BadCorrectness.tsx     — noArrayIndexAsKey など
│   │   ├── BadJsPerformance.tsx   — asyncParallel / jsEarlyExit など
│   │   └── BadPerformance.tsx     — noInlinePropOnMemoComponent など
│   │
│   └── good-examples/         # 上記を修正した Good Code（検証用）
│       ├── GoodStateEffects.tsx
│       ├── GoodArchitecture.tsx
│       ├── GoodSecurity.tsx
│       ├── GoodCorrectness.tsx
│       ├── GoodJsPerformance.tsx
│       └── GoodPerformance.tsx
│
├── docs/
│   ├── react-doctor.md            — react-doctor の概要・API・設定リファレンス
│   ├── react-doctor-rules.md      — 全ルール詳細（Bad/Good コード例付き）
│   ├── react-doctor-demo-result.md — Bad Code スキャン結果レポート
│   └── react-doctor-fix-result.md  — Bad → Good 修正後の比較レポート
│
└── .github/
    └── workflows/
        └── react-doctor.yml       — PR 作成時に main との差分をスキャン
```

---

## react-doctor の検証結果

### Bad Code スキャン

| | |
|---|---|
| エラー | **12 件** |
| 警告 | **24 件** |
| 対象ファイル | 7 ファイル |
| 実行時間 | 843ms |

検出されたカテゴリ: 状態管理とエフェクト / アーキテクチャ / セキュリティ / 正確性 / JS パフォーマンス / React パフォーマンス

### Good Code スキャン（修正後）

| | |
|---|---|
| エラー | **0 件** |
| 警告（機能的） | **0 件** |

修正内容の詳細は [`docs/react-doctor-fix-result.md`](./docs/react-doctor-fix-result.md) を参照してください。

---

## GitHub Actions

`main` ブランチへの PR 作成・更新時に、変更されたファイルのみを react-doctor でスキャンし、結果を PR コメントに投稿します。

```
## 🟢 React Doctor — Passed

> Scanned diff against `main` branch

| | |
|---|---|
| Errors   | ✅ 0 |
| Warnings | ✅ 0 |
| Files scanned | 2 |
| Elapsed | 312ms |
```

ジョブはエラーがあっても成功扱い（non-blocking）で、マージをブロックしません。

---

## ドキュメント

| ファイル | 内容 |
|---|---|
| [react-doctor.md](./docs/react-doctor.md) | インストール・API・設定・スコアの仕組み |
| [react-doctor-rules.md](./docs/react-doctor-rules.md) | 全ルール詳細（Bad/Good コード例付き） |
| [react-doctor-demo-result.md](./docs/react-doctor-demo-result.md) | Bad Code スキャン結果レポート |
| [react-doctor-fix-result.md](./docs/react-doctor-fix-result.md) | Bad → Good 修正比較レポート |
# demo-react-doctor
