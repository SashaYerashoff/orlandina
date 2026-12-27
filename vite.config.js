import {defineConfig} from 'vite'

export default defineConfig({
  base:'./',
  server:{host:'127.0.0.1'},
  optimizeDeps:{
    include:['three','three/addons/controls/OrbitControls.js','three/addons/geometries/RoundedBoxGeometry.js','three/addons/utils/BufferGeometryUtils.js','three/addons/objects/Reflector.js','@dimforge/rapier3d-compat'],
  },
  build:{
    target:'es2022',
    rollupOptions:{output:{manualChunks(id){
       if(id.includes('node_modules/three/'))return 'three'
       if(id.includes('node_modules/@dimforge/'))return 'rapier'
    }}}
  }
})
