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

    // Sparkle particle effect
    this.add.particles(0, 0, 'fallback-white', {
      emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(0, 0, 70, 70) },
      scale: { start: 0.2, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: 500,
      blendMode: 'ADD',
      frequency: -1
    });

    this.updateBoard(this.boardData, this.selected);
  }

  updateBoard(board: { id: string; type: GemType }[][], selected: { r: number; c: number } | null) {
    const oldBoard = this.boardData;
    this.boardData = board;
    this.selected = selected;
    if (!this.scene.isActive('GameScene')) return;

    const currentIds = new Set<string>();

    board.forEach((row, r) => {
      row.forEach((gem, c) => {
        if (gem.type === 'empty') return;
        currentIds.add(gem.id);

        const targetX = this.startX + c * this.cellSize;
        const targetY = this.startY + r * this.cellSize;

        let sprite = this.gems.get(gem.id);
        if (!sprite) {
          // Gem falling from above
          const texture = this.textures.exists(gem.type) ? gem.type : `fallback-${gem.type}`;
          sprite = this.add.sprite(targetX, targetY - 200, texture);
          sprite.setInteractive();
          sprite.on('pointerdown', () => this.onSelectCallback?.(r, c));
          this.gems.set(gem.id, sprite);
          
          this.tweens.add({
            targets: sprite,
            y: targetY,
            duration: 400,
            ease: 'Bounce.easeOut'
          });
        } else {
          // Gem Swap or Fall animation
          if (sprite.x !== targetX || sprite.y !== targetY) {
            this.tweens.add({
              targets: sprite,
              x: targetX,
              y: targetY,
              duration: 300,
              ease: 'Power2'
            });
          }
        }

        sprite.setScale(isSelected(r, c, selected) ? 1.2 : 1.0);
      });
    });

    // Remove gems with animation
    for (const [id, sprite] of this.gems.entries()) {
      if (!currentIds.has(id)) {
        // Disappearance effect
        this.tweens.add({
          targets: sprite,
          scale: 0,
          alpha: 0,
          duration: 300,
          onComplete: () => {
            sprite.destroy();
            this.gems.delete(id);
          }
        });
        
        // Simple sparkle at position
        const emitter = this.add.particles(sprite.x, sprite.y, 'fallback-yellow', {
          speed: { min: -100, max: 100 },
          scale: { start: 0.1, end: 0 },
          lifespan: 400,
          quantity: 5,
          blendMode: 'ADD'
        });
        this.time.delayedCall(400, () => emitter.destroy());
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
        pointerEvents: 'none'
      }} 
    />
  );
};

export default PhaserCanvas;
