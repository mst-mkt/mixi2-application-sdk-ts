# `CONTRIBUTING.md`

## 開発環境の構築

### 必要なツール

- [Vite+](https://viteplus.dev/guide/)
- [Node.js](https://nodejs.org/)
- [pnpm](https://pnpm.io/)

### 準備

```bash
git clone https://github.com/mst-mkt/mixi2-application-sdk-ts.git
cd mixi2-application-sdk-ts
```

#### 依存のインストール

```bash
vp install
```

## 開発

```bash
vp run -F @mst-mkt/mixi2-application-sdk-ts generate  # buf generate
vp run -F './packages/*' build                        # vp pack
vp test run                                           # test
vp test                                               # test (watch)
vp run check                                          # lint, format, typecheck
vp run fix                                            # lint, format (fix)
```

- format, lint の設定は `vite.config.ts` の `fmt`, `lint` を参照
- `src/gen/` は自動生成コードのため手動で編集しない

## Pull Request

1. `main` ブランチから新しいブランチを作成する
2. `vp run check` と `vp test run` が通ることを確認する
3. 必要に応じて changelog を追加する
4. Pull Request を作成する

### CI

Pull Request では以下が自動実行されます。すべて通過する必要があります。

- `vp run check`: lint, format, typecheck
- `vp test run`: test

### Changelog

リリースは [Tegami](https://tegami.fuma-nama.dev) で管理しています。
ユーザーに影響のある変更 (機能追加、バグ修正、破壊的変更など) には、以下のコマンドで changelog を追加してください。
ユーザーに影響しない変更では不要です。

```bash
vp run tegami
```

## Issue

バグの報告や機能要望は [GitHub Issues](https://github.com/mst-mkt/mixi2-application-sdk-ts/issues/new/choose) からお願いします。

## License

[Apache License 2.0](./LICENSE)
