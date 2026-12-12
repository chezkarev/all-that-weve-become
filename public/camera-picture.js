export const FIXED_PICTURE_ROTATION=90;
export const rotationForCamera=facingMode=>facingMode==='user'?90:270;
export function normalizePictureRotation(value){const n=Number(value);if(!Number.isFinite(n)||n%90!==0)throw new RangeError('Picture rotation must be a quarter turn.');return((n%360)+360)%360;}
export function pictureGeometry(width,height,rotation=FIXED_PICTURE_ROTATION){const angle=normalizePictureRotation(rotation),quarterTurn=angle%180!==0,orientedWidth=quarterTurn?height:width,orientedHeight=quarterTurn?width:height;return{angle,radians:angle*Math.PI/180,quarterTurn,orientedWidth,orientedHeight,scale:Math.max(1280/orientedWidth,720/orientedHeight)};}
