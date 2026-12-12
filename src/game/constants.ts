import { PlaneConfig, PlaneType } from '../types/game';

export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 680;

export const PLANES: Record<PlaneType, PlaneConfig> = {
  HAWKTAIL: {
    id: 'HAWKTAIL',
    name: 'TB-7 HAWKTAIL',
    subName: '鷹尾式雙尾樑重戰機',
    typeDesc: '全能平衡型 / 雙發動機重型火炮',
    origin: 'NORTHWIND SQUADRON',
    speed: 5.2,
    fireRate: 6,
    shotPower: 12,
    lightningStyle: 'HOMING',
    lightningDesc: '連續追蹤超高壓天雷 · 集中直擊高威脅重裝甲單位',
    accentColor: '#00d2ff',
    hullColor: '#3a4b53',
  },
  KESTREL: {
    id: 'KESTREL',
    name: 'KX-3 KESTREL',
    subName: '紅隼式前翼攔截機',
    typeDesc: '極速高機動 / 扇形擴散多管連射',
    origin: 'CORAL BAY WING',
    speed: 6.0,
    fireRate: 5,
    shotPower: 9,
    lightningStyle: 'FORK',
    lightningDesc: '狂暴分支連鎖電弧 · 瞬間殲滅全螢幕多重目標',
    accentColor: '#39ff14',
    hullColor: '#25442e',
  },
  MAPLEWING: {
    id: 'MAPLEWING',
    name: 'MW-9 MAPLEWING',
    subName: '楓翼式重裝轟炸殲擊機',
    typeDesc: '高耐久重裝甲 / 高爆穿甲迫擊加農砲',
    origin: 'HIGHLAND AIR GUARD',
    speed: 4.5,
    fireRate: 7,
    shotPower: 17,
    lightningStyle: 'BLAST',
    lightningDesc: '離子落雷震爆圈 · 巨大範圍消彈與地面堡壘轟炸',
    accentColor: '#ff9900',
    hullColor: '#42372d',
  },
};

export const MEDAL_SCORES = [100, 500, 1000, 2000, 5000];
export const MEDAL_COLORS = ['#cd7f32', '#c0c0c0', '#ffd700', '#00f0ff', '#ff3366'];

export const MAX_CHARGE_FRAMES = 50; // ~0.83 seconds at 60fps
export const DEFAULT_LIVES = 3;
export const DEFAULT_BOMBS = 3;
export const MAX_POWER_LEVEL = 4;
