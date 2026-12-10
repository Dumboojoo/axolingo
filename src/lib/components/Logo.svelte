<!--
  The Axolingo logo (assets/logo.png). Vite bundles the file and adds a content
  hash to its name, so browsers can cache it forever.
-->
<script lang="ts">
  import logoUrl from '#assets/logo.png';
  import { t } from '#lib/i18n/index.ts';

  // Intrinsic size of assets/logo.png. Lets the browser reserve space before the image loads.
  const WIDTH = 1344;
  const HEIGHT = 756;
</script>

<img class="logo" src={logoUrl} alt={t('app.logo_alt')} width={WIDTH} height={HEIGHT} />

<style>
  .logo {
    display: block;
    width: 100%;
    max-width: 26rem;
    height: auto;
  }
</style>
