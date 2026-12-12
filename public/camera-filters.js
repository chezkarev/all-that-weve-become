export const CAMERA_FILTERS=Object.freeze([
 {id:'natural',name:'Natural',css:'none'},
 {id:'vintage',name:'Vintage',css:'sepia(0.24) saturate(0.72) contrast(0.94) brightness(1.06)'},
 {id:'old-film',name:'Old Film',css:'sepia(0.78) saturate(0.5) contrast(0.8) brightness(1.08)'},
 {id:'golden',name:'Golden',css:'sepia(0.38) saturate(1.18) contrast(1.02) brightness(1.08)'},
 {id:'soft',name:'Soft',css:'saturate(0.78) contrast(0.84) brightness(1.12)'},
 {id:'mono',name:'B&W',css:'grayscale(1) contrast(1.12) brightness(1.03)'}
].map(Object.freeze));
export const cameraFilter=id=>CAMERA_FILTERS.find(f=>f.id===id)||CAMERA_FILTERS[1];
export function loadCameraFilter(storage=localStorage){try{return cameraFilter(storage.getItem('memory-camera-filter')).id;}catch{return 'vintage';}}
export function saveCameraFilter(id,storage=localStorage){const key=cameraFilter(id).id;try{storage.setItem('memory-camera-filter',key);}catch{}return key;}
