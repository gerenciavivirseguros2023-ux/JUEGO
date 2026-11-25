// Texturas (versión reducida para PREVIVA: solo corteza de roble y hojas de roble y fresno).
// Corteza: Poly Haven (CC0). Código original: ez-tree © 2024 Daniel Greenheck (MIT).
import * as THREE from 'three';

import oakAo from './assets/bark/oak_ao.webp';
import oakColor from './assets/bark/oak_color.webp';
import oakNormal from './assets/bark/oak_normal.webp';
import oakRoughness from './assets/bark/oak_roughness.webp';

import ashLeaves from './assets/leaves/ash_color.png';
import oakLeaves from './assets/leaves/oak_color.png';

const textureLoader = new THREE.TextureLoader();

/**
 * Gets a bark texture for the specified bark type
 * @param {string} barkType 
 * @param {'ao' | 'color' | 'normal' | 'roughness'} fileType 
 * @param {THREE.Vector2} scale 
 * @returns 
 */
export function getBarkTexture(barkType, fileType, scale = { x: 1, y: 1 }) {
  const texture = all().bark[barkType][fileType];
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.x = scale.x;
  texture.repeat.y = 1 / scale.y;
  return texture;
}

/**
 * Gets the leaf texture for the specified leaf type
 * @param {string} leafType 
 * @returns 
 */
export function getLeafTexture(leafType) {
  return all().leaves[leafType];
}

/**
 * 
 * @param {string} url Path to texture
 * @param {THREE.Vector2} scale Scale of the texture repeat
 * @param {boolean} srgb Set to true to set texture color space to SRGB
 * @returns {THREE.Texture}
 */
const loadTexture = (url, srgb = true) => {
  const texture = textureLoader.load(url);
  texture.premultiplyAlpha = true;
  if (srgb) {
    texture.colorSpace = THREE.SRGBColorSpace;
  }

  return texture;
};

let textures = null;
function all() {
  if (textures) return textures;
  const oak = { ao: loadTexture(oakAo, false), color: loadTexture(oakColor), normal: loadTexture(oakNormal, false), roughness: loadTexture(oakRoughness, false) };
  const ash = loadTexture(ashLeaves), oakL = loadTexture(oakLeaves);
  textures = { bark: { birch: oak, oak, pine: oak, willow: oak }, leaves: { ash, aspen: ash, oak: oakL, pine: oakL } };
  return textures;
}
