import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';

class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  create() {
    this.add.text(360, 640, 'PHASER ENGINE ACTIVE', {
      fontSize: '32px',
      color: '#ffffff'
    }).setOrigin(0.5);
  }
}

const PhaserCanvas: React.FC = () => {
  const gameRef = useRef<HTMLDivElement>(null);
  const phaserInstance = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!gameRef.current || phaserInstance.current) return;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      width: 720,
      height: 1280,
      parent: gameRef.current,
      backgroundColor: "#0f172a",
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      scene: [GameScene]
    };

    phaserInstance.current = new Phaser.Game(config);

    return () => {
      if (phaserInstance.current) {
        phaserInstance.current.destroy(true);
        phaserInstance.current = null;
      }
    };
  }, []);

  return (
    <div 
      ref={gameRef} 
      style={{ 
        width: '100%', 
        height: '100%', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        position: 'absolute',
        top: 0,
        left: 0,
        zIndex: -1 
      }} 
    />
  );
};

export default PhaserCanvas;
