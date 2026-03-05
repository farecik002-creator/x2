import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { GemType } from '@/hooks/useMatch3';

interface PhaserCanvasProps {
  board: { id: string; type: GemType }[][];
  selected: { r: number; c: number } | null;
  onSelect: (r: number, c: number) => void;
}

class GameScene extends Phaser.Scene {
  private gems: Map<string, Phaser.GameObjects.Sprite> = new Map();
  private boardData: { id: string; type: GemType }[][] = [];
  private selected: { r: number; c: number } | null = null;
  private onSelectCallback?: (r: number, c: number) => void;
  
  private readonly startX = 60;
  private readonly startY = 400;
  private readonly cellSize = 85;

  constructor() {
    super('GameScene');
  }

  init(data: { onSelect: (r: number, c: number) => void }) {
    this.onSelectCallback = data.onSelect;
  }

  preload() {
    const colors = ['blue', 'red', 'green', 'purple', 'yellow', 'cyan'];
    colors.forEach(color => {
      // Use a generated texture if the file is missing
      this.load.image(color, `/gems/${color}.png`);
    });
  }

  create() {
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });
    const colors = {
      blue: 0x3b82f6,
      red: 0xef4444,
      green: 0x22c55e,
      purple: 0xa855f7,
      yellow: 0xeab308,
      cyan: 0x06b6d4,
      empty: 0x000000
    };

    Object.entries(colors).forEach(([name, color]) => {
      graphics.clear();
      graphics.fillStyle(color, 1);
      graphics.fillRoundedRect(0, 0, 70, 70, 10);
      graphics.generateTexture(`fallback-${name}`, 70, 70);
    });

    this.updateBoard(this.boardData, this.selected);
  }

  updateBoard(board: { id: string; type: GemType }[][], selected: { r: number; c: number } | null) {
    this.boardData = board;
    this.selected = selected;
    if (!this.scene.isActive('GameScene')) return;

    const currentIds = new Set<string>();

    board.forEach((row, r) => {
      row.forEach((gem, c) => {
        if (gem.type === 'empty') return;
        currentIds.add(gem.id);

        const x = this.startX + c * this.cellSize;
        const y = this.startY + r * this.cellSize;

        let sprite = this.gems.get(gem.id);
        if (!sprite) {
          const texture = this.textures.exists(gem.type) ? gem.type : `fallback-${gem.type}`;
          sprite = this.add.sprite(x, y, texture);
          sprite.setInteractive();
          sprite.on('pointerdown', () => this.onSelectCallback?.(r, c));
          this.gems.set(gem.id, sprite);
        }

        sprite.setPosition(x, y);
        sprite.setScale(isSelected(r, c, selected) ? 1.2 : 1.0);
        sprite.setAlpha(1);
      });
    });

    // Remove gems that are no longer in the board
    for (const [id, sprite] of this.gems.entries()) {
      if (!currentIds.has(id)) {
        sprite.destroy();
        this.gems.delete(id);
      }
    }
  }
}

function isSelected(r: number, c: number, selected: { r: number; c: number } | null) {
  return selected?.r === r && selected?.c === c;
}

const PhaserCanvas: React.FC<PhaserCanvasProps> = ({ board, selected, onSelect }) => {
  const gameRef = useRef<HTMLDivElement>(null);
  const phaserInstance = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!gameRef.current || phaserInstance.current) return;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      width: 720,
      height: 1280,
      parent: gameRef.current,
      transparent: true,
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      scene: [GameScene]
    };

    phaserInstance.current = new Phaser.Game(config);
    phaserInstance.current.scene.start('GameScene', { onSelect });

    return () => {
      if (phaserInstance.current) {
        phaserInstance.current.destroy(true);
        phaserInstance.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (phaserInstance.current) {
      const scene = phaserInstance.current.scene.getScene('GameScene') as GameScene;
      if (scene) {
        scene.updateBoard(board, selected);
      }
    }
  }, [board, selected]);

  return (
    <div 
      ref={gameRef} 
      style={{ 
        width: '100%', 
        height: '100%', 
        position: 'absolute',
        top: 0,
        left: 0,
        zIndex: 5,
        pointerEvents: 'none' // Allow clicks to pass through except where handled by Phaser
      }} 
    />
  );
};

export default PhaserCanvas;
