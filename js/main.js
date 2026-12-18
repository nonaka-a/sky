class MaimaiGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');

    this.isPlaying = false;
    this.isPaused = false;
    this.isRespawning = false;

    // 通貨（スカイ）と所持アイテム・昼夜状態管理
    this.skyCount = this._loadSkyCount();
    this.ownedItems = this._loadOwnedItems();
    this.isNightWorld = this._loadNightMode();
    this.wingsDesired = false;
    this.sunglassesDesired = false;
    this.isAtShopCounter = false;
    this.isShopAsking = false;

    // エリア管理（'sky' | 'castle' | 'sun_moon' | 'giant_island' | 'rain_land' | 'mini_skySlider' | 'mini_flyContest' | 'mini_pinball' | 'mini_giantRace' | 'mini_hideSeek' | 'mini_magicBroom'）
    this.currentArea = 'sky';
    this.remoteArea = 'sky';
    this.isAreaTransitioning = false;
    this.areaPortalCooldown = 0;

    // 協力プレイ管理
    this.gameMode = 'solo'; // 'solo' | 'host' | 'guest'
    this.remotePlayer = null;
    this.remoteHeartState = null;
    this.remoteStarState = null;
    this.remoteGiantState = null;
    this.netSendTimer = 0;

    // 巨大まいまい乗り・会話状態
    this._ridingGiantMaimai = null;
    this.isTouchingGiantRed = false;
    this.isGiantRedAsking = false;
    this.giantRedTalkPhase = 0;
    this.giantRedTalkCooldown = 0;
    this.giantRaceResultTalk = {
      active: false,
      rank: 0,
      lines: [],
      index: 0
    };

    // 太陽と月の会話状態
    this.isTouchingSunMoon = false;
    this.isSunMoonAsking = false;
    this.sunMoonTalkPhase = 0;
    this.sunMoonTalkCooldown = 0;

    // 巨人島への飛び込みジャンプ演出状態
    this.giantIntro = {
      active: false,
      timer: 0,
      duration: 1.35,
      gravity: 52.0,
      vy0: 0,
      startPos: new THREE.Vector3(),
      landPos: new THREE.Vector3()
    };

    // NPCふれあい・ポータル確認状態
    this.isTouchingHeart = false;
    this.isTouchingStar = false;
    this.isTouchingPurple = false;
    this.isTouchingPink = false;
    this.isTouchingTransparent = false;
    this.isTouchingWhite = false;
    this.isTouchingRainStar = false;
    this.isTouchingRainHeart = false;
    this.isTouchingRainCloud = false;
    this.isTouchingRainExit = false;
    this.isStarAsking = false;
    this.isPinkAsking = false;
    this.isRainCloudAsking = false;
    this.isRainExitAsking = false;
    this.isWhiteMagicAsking = false;
    this.isWhiteBroomTransitionReady = false;
    this.whiteBroomClearTalk = false;
    this.pinkDialogueIndex = 0;
    this.whiteTalk = {
      active: false,
      lines: [
        'おや、あかまいまい。\nこんなところで会うとわのぉ。',
        'ここはレインランド、ずーっと雨が\nふりつづける静かなばしょじゃ。',
        'わしはここが好きでの。\nよく景色をながめにくるんじゃよ'
      ],
      index: 0
    };
    this.rainStarTalk = {
      active: false,
      lines: [
        'しろまいまいには会った？',
        'もし、しろまいまいに\n何かおしえてもらいたかったら、\n[[red:おしゃべり]]を使うといいよ'
      ],
      index: 0
    };
    this.rainHeartTalk = {
      active: false,
      lines: [
        'しろまいまいって、\nだいまほうつかいなんだってね',
        'わたしも[[まほうのほうき]]の使い方\nきいてみようかなぁ'
      ],
      index: 0
    };

    // 豆の木イベントカットシーン状態
    this.beanstalkCutscene = {
      active: false,
      timer: 0,
      seedThrown: false,
      seedLanded: false,
      rumbleStarted: false,
      surprised: false
    };

    // スカイスライダー用カメラオフセット
    this.sliderCamYawOffset = 0;
    this.sliderCamPitchOffset = 0;

    // 計算用一時オブジェクト（GC抑制）
    this._boundLoop = (t) => this._loop(t);
    this._tmpCamTarget = new THREE.Vector3();
    this._tmpCutsceneQuat1 = new THREE.Quaternion();
    this._tmpCutsceneQuat2 = new THREE.Quaternion();
    this._tmpAxisX = new THREE.Vector3(1, 0, 0);
    this._tmpAxisY = new THREE.Vector3(0, 1, 0);

    // Three.js 基本セットアップ
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputEncoding = THREE.sRGBEncoding;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      58,
      window.innerWidth / window.innerHeight,
      0.1,
      420
    );

    this.camYaw = 0;
    this.camPitch = 0.36;
    this.camDist = 10.5;
    this.camLookTarget = new THREE.Vector3(0, 2, 0);

    // ゲームシステム初期化（サブエリア・ミニゲームは進入時に遅延生成）
    this.sound = new SoundManager();
    this.network = new NetworkManager();
    this.world = new SkyWorld(this.scene);
    this.world.setNightMode(this.isNightWorld);
    this.world.gardenIsland.setBeanstalkGrown(!!this.ownedItems.beanstalk_grown);
    this.castleInterior = null;
    this.sunMoonSpace = null;
    this.giantIsland = null;
    this.rainLand = null;
    this.miniSkySlider = null;
    this.miniFlyContest = null;
    this.miniPinball = null;
    this.miniGiantRace = null;
    this.miniHideSeek = null;
    this.miniMagicBroom = null;
    this.miniMagicalGrandPrix = null;
    this.titleLogo3d = new TitleLogo3D(document.getElementById('title-logo-canvas'));
    this.player = new Player(this.scene, { colorTheme: 'red' });
    this.controls = new ControlsManager();
    this.physics = new PhysicsSystem();
    this.ui = new UIManager(this);
    this.ui.updateSkyCount(this.skyCount, false);
    this._syncWingsButtonAndEquip();

    this.world.starBuddy.onTagStarted = () => {
      if (!this.isPlaying) return;
      this.sound.playStarGreet();
      this.ui.showDialogue('ボクをつかまえてね！', 4.0, 'star', false);
      if (this.gameMode === 'host' && this.network.isConnected) {
        this.network.send({ type: 'star_msg', msg: 'ボクをつかまえてね！', se: 'star' });
      }
    };

    this.lastTime = performance.now();

    this._bindNetworkEvents();
    window.addEventListener('resize', () => this.onResize());
    window.addEventListener('keydown', (e) => {
      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
      if (e.repeat) return;
      if (e.key === '^') {
        this.addSky(100);
        this.ui.refreshShopUI();
        this.sound.playCoin();
      }
    });

    this.world.updateChunks(this.player.position, 0.016);
    this._updateCamera(1.0);

    requestAnimationFrame(this._boundLoop);
  }

  _ensureCastleInterior() {
    if (!this.castleInterior) {
      this.castleInterior = new CastleInterior();
    }
    return this.castleInterior;
  }

  _ensureSunMoonSpace() {
    if (!this.sunMoonSpace) {
      this.sunMoonSpace = new SunMoonSpace(this.isNightWorld);
    }
    return this.sunMoonSpace;
  }

  _ensureGiantIsland() {
    if (!this.giantIsland) {
      this.giantIsland = new GiantIsland();
      this.giantIsland.setNightMode(this.isNightWorld);
    }
    return this.giantIsland;
  }

  _ensureRainLand() {
    if (!this.rainLand) {
      this.rainLand = new RainLand();
    }
    return this.rainLand;
  }

  _ensureMiniSkySlider() {
    if (!this.miniSkySlider) {
      this.miniSkySlider = new MiniSkySlider();
    }
    return this.miniSkySlider;
  }

  _ensureMiniFlyContest() {
    if (!this.miniFlyContest) {
      this.miniFlyContest = new MiniFlyContest();
    }
    return this.miniFlyContest;
  }

  _ensureMiniPinball() {
    if (!this.miniPinball) {
      this.miniPinball = new MiniPinball();
    }
    return this.miniPinball;
  }

  _ensureMiniGiantRace() {
    if (!this.miniGiantRace) {
      this.miniGiantRace = new MiniGiantRace();
      this.miniGiantRace.setNightMode(this.isNightWorld);
    }
    return this.miniGiantRace;
  }

  _ensureMiniHideSeek() {
    if (!this.miniHideSeek) {
      this.miniHideSeek = new MiniHideSeek();
    }
    return this.miniHideSeek;
  }

  _ensureMiniMagicBroom() {
    const rain = this._ensureRainLand();
    if (!this.miniMagicBroom) {
      this.miniMagicBroom = new MiniMagicBroom(rain);
    }
    return this.miniMagicBroom;
  }

  _ensureMiniMagicalGrandPrix() {
    if (!this.miniMagicalGrandPrix) {
      this.miniMagicalGrandPrix = new MiniMagicalGrandPrix();
    }
    return this.miniMagicalGrandPrix;
  }

  _getActiveScene() {
    if (this.currentArea === 'castle') return this.castleInterior.scene;
    if (this.currentArea === 'sun_moon') return this.sunMoonSpace.scene;
    if (this.currentArea === 'giant_island') return this.giantIsland.scene;
    if (this.currentArea === 'rain_land' || this.currentArea === 'mini_magicBroom') return this.rainLand.scene;
    if (this.currentArea === 'mini_skySlider') return this.miniSkySlider.scene;
    if (this.currentArea === 'mini_flyContest') return this.miniFlyContest.scene;
    if (this.currentArea === 'mini_pinball') return this.miniPinball.scene;
    if (this.currentArea === 'mini_giantRace') return this.miniGiantRace.scene;
    if (this.currentArea === 'mini_hideSeek') return this.miniHideSeek.scene;
    if (this.currentArea === 'mini_magicalGrandPrix') return this.miniMagicalGrandPrix.scene;
    return this.scene;
  }

  acceptStarTag() {
    this.isStarAsking = false;
    this.isTouchingStar = true;
    this.ui.showDialogue('じゃあ、鬼ごっこしよう！', 5.0, 'star', false);

    if (this.gameMode === 'guest' && this.network.isConnected) {
      this.network.send({ type: 'star_tag', action: 'start' });
    } else {
      this.world.starBuddy.startTagPrepare(this.player.position, this.world);
      if (this.gameMode === 'host' && this.network.isConnected) {
        this.network.send({ type: 'star_msg', msg: 'じゃあ、鬼ごっこしよう！', se: 'star' });
      }
    }
  }

  _finishStarTag(notifyGuest = false) {
    this.isTouchingStar = true;
    this.isStarAsking = false;
    this.world.starBuddy.catchInTag();
    this.player.setExpression('happy', 1.5);
    this.sound.playStarWin();
    this.ui.showDialogue('すごいね！まいまいのかち！', 4.5, 'star', false);
    if (notifyGuest && this.gameMode === 'host' && this.network.isConnected) {
      this.network.send({ type: 'star_msg', msg: 'すごいね！まいまいのかち！', se: 'star_win' });
    }
  }

  startGame(mode = 'solo', roomId = '') {
    this.gameMode = mode;
    this.currentArea = 'sky';
    this.remoteArea = 'sky';
    this.sound.setBgmMode('default');
    this.isAreaTransitioning = false;
    this.areaPortalCooldown = 0;
    this._ridingGiantMaimai = null;
    this.isTouchingGiantRed = false;
    this.isGiantRedAsking = false;
    this.giantRedTalkPhase = 0;
    this.giantRedTalkCooldown = 0;
    this.isTouchingSunMoon = false;
    this.isSunMoonAsking = false;
    this.sunMoonTalkPhase = 0;
    this.sunMoonTalkCooldown = 0;
    if (this.sunMoonSpace) {
      this.sunMoonSpace.abortSwapCutscene();
    }
    this._endGiantRaceResultDialogue(false);
    this.giantIntro.active = false;
    this.remoteGiantState = null;

    this._endBeanstalkCutscene(true);
    this.controls.reset();
    this.physics.resetCooldowns();
    this.isTouchingHeart = false;
    this.isTouchingStar = false;
    this.isTouchingPurple = false;
    this.isTouchingPink = false;
    this.isTouchingTransparent = false;
    this.isTouchingWhite = false;
    this.isTouchingRainStar = false;
    this.isTouchingRainHeart = false;
    this.isTouchingRainCloud = false;
    this.isTouchingRainExit = false;
    this.isStarAsking = false;
    this.isPinkAsking = false;
    this.isRainCloudAsking = false;
    this.isRainExitAsking = false;
    this.isWhiteMagicAsking = false;
    this.isWhiteBroomTransitionReady = false;
    this.whiteBroomClearTalk = false;
    this.pinkDialogueIndex = 0;
    this.whiteTalk.active = false;
    this.whiteTalk.index = 0;
    this.rainStarTalk.active = false;
    this.rainStarTalk.index = 0;
    this.rainHeartTalk.active = false;
    this.rainHeartTalk.index = 0;
    if (this.rainLand) {
      this.rainLand.resetBuddies();
      this.rainLand.setMiniGameMode(false);
    }
    if (this.miniMagicBroom) {
      this.miniMagicBroom.broomGroup.visible = false;
      if (this.miniMagicBroom.broomReflGroup) {
        this.miniMagicBroom.broomReflGroup.visible = false;
      }
      for (const r of this.miniMagicBroom.rings) {
        r.group.visible = false;
      }
    }

    const isYellow = mode === 'guest';
    this.player.setScene(this.scene);
    this.player.setColorTheme(isYellow ? 'yellow' : 'red');
    this.player.setChatText('');
    this.ui.applyStartGameUI(mode, roomId, isYellow);
    this.ui.updateSkyCount(this.skyCount, false);
    this._syncWingsButtonAndEquip();

    if (mode === 'solo') {
      this._removeRemotePlayer();
    }

    this.player.resetTo(new THREE.Vector3(0, 4.5, 0));
    this.player.safeCloud = null;
    this.player.safeLocalOffset.set(0, 3.5, 0);
    this.player.safeFallbackPos.set(0, 4.5, 0);
    this.world.setNightMode(this.isNightWorld);
    this.world.resetSessionCoins();
    if (this.castleInterior) {
      this.castleInterior.resetTransparentCoins();
    }
    if (this.giantIsland) {
      this.giantIsland.resetCoins();
      this.giantIsland.resetMaimais();
    }
    if (this.rainLand) {
      this.rainLand.resetCoins();
    }
    this.world.gardenIsland.setBeanstalkGrown(!!this.ownedItems.beanstalk_grown);
    this.world.heartBuddy.reset();
    this.world.starBuddy.reset();
    this.world.purpleBuddy.reset();
    this.world.pinkBuddy.reset();
    this.world.transparentBuddy.reset();
    this.camYaw = 0;
    this.camPitch = 0.36;

    this.isPlaying = true;
    this.isPaused = false;
  }

  backToTitle() {
    this.network.disconnect();
    this._removeRemotePlayer();
    this.gameMode = 'solo';
    this.currentArea = 'sky';
    this.remoteArea = 'sky';
    this.sound.setBgmMode('default');
    this.isAreaTransitioning = false;
    this.areaPortalCooldown = 0;
    this._ridingGiantMaimai = null;
    this.isTouchingGiantRed = false;
    this.isGiantRedAsking = false;
    this.giantRedTalkPhase = 0;
    this.giantRedTalkCooldown = 0;
    this.isTouchingSunMoon = false;
    this.isSunMoonAsking = false;
    this.sunMoonTalkPhase = 0;
    this.sunMoonTalkCooldown = 0;
    if (this.sunMoonSpace) {
      this.sunMoonSpace.abortSwapCutscene();
    }
    this._endGiantRaceResultDialogue(false);
    this.giantIntro.active = false;
    this.remoteGiantState = null;

    this._endBeanstalkCutscene(true);
    this.isPlaying = false;
    this.isPaused = false;
    this.ui.applyBackToTitleUI();
    this.controls.reset();
    this.physics.resetCooldowns();
    this.isTouchingHeart = false;
    this.isTouchingStar = false;
    this.isTouchingPurple = false;
    this.isTouchingPink = false;
    this.isTouchingTransparent = false;
    this.isTouchingWhite = false;
    this.isTouchingRainStar = false;
    this.isTouchingRainHeart = false;
    this.isTouchingRainCloud = false;
    this.isTouchingRainExit = false;
    this.isStarAsking = false;
    this.isPinkAsking = false;
    this.isRainCloudAsking = false;
    this.isRainExitAsking = false;
    this.isWhiteMagicAsking = false;
    this.isWhiteBroomTransitionReady = false;
    this.whiteBroomClearTalk = false;
    this.pinkDialogueIndex = 0;
    this.whiteTalk.active = false;
    this.whiteTalk.index = 0;
    this.rainStarTalk.active = false;
    this.rainStarTalk.index = 0;
    this.rainHeartTalk.active = false;
    this.rainHeartTalk.index = 0;
    if (this.rainLand) {
      this.rainLand.resetBuddies();
      this.rainLand.setMiniGameMode(false);
    }
    if (this.miniMagicBroom) {
      this.miniMagicBroom.broomGroup.visible = false;
      if (this.miniMagicBroom.broomReflGroup) {
        this.miniMagicBroom.broomReflGroup.visible = false;
      }
      for (const r of this.miniMagicBroom.rings) {
        r.group.visible = false;
      }
    }
    this.isAtShopCounter = false;
    this.wingsDesired = false;
    this.sunglassesDesired = false;

    this.player.setScene(this.scene);
    this.player.setColorTheme('red');
    this.player.setChatText('');
    this._syncWingsButtonAndEquip();
    this.player.resetTo(new THREE.Vector3(0, 4.5, 0));
    this.world.setNightMode(this.isNightWorld);
    this.world.resetSessionCoins();
    if (this.castleInterior) {
      this.castleInterior.resetTransparentCoins();
    }
    if (this.giantIsland) {
      this.giantIsland.resetCoins();
      this.giantIsland.resetMaimais();
    }
    if (this.rainLand) {
      this.rainLand.resetCoins();
    }
    this.world.gardenIsland.setBeanstalkGrown(!!this.ownedItems.beanstalk_grown);
    this.world.heartBuddy.reset();
    this.world.starBuddy.reset();
    this.world.purpleBuddy.reset();
    this.world.pinkBuddy.reset();
    this.world.transparentBuddy.reset();
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  _getCurrentShadowInfo(px, py, pz) {
    if (this.currentArea === 'castle') {
      return this.castleInterior.getShadowGroundInfo(px, py, pz);
    }
    if (this.currentArea === 'sun_moon') {
      return this.sunMoonSpace.getShadowGroundInfo(px, py, pz);
    }
    if (this.currentArea === 'giant_island') {
      return this.giantIsland.getShadowGroundInfo(px, py, pz);
    }
    if (this.currentArea === 'rain_land' || this.currentArea === 'mini_magicBroom') {
      return this.rainLand.getShadowGroundInfo(px, py, pz);
    }
    if (this.currentArea === 'mini_skySlider') {
      return this.miniSkySlider.getShadowGroundInfo(px, py, pz);
    }
    if (this.currentArea === 'mini_flyContest') {
      return this.miniFlyContest.getShadowGroundInfo(px, py, pz);
    }
    if (this.currentArea === 'mini_pinball' || this.currentArea === 'mini_magicalGrandPrix') {
      return null;
    }
    if (this.currentArea === 'mini_giantRace') {
      return this.miniGiantRace.getShadowGroundInfo(px, py, pz);
    }
    if (this.currentArea === 'mini_hideSeek') {
      return this.miniHideSeek.getShadowGroundInfo(px, py, pz);
    }
    return this.world.getShadowGroundInfo(px, py, pz);
  }

  _loop(now) {
    requestAnimationFrame(this._boundLoop);

    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.isPlaying && !this.isPaused) {
      this._updateGame(dt);
    } else if (this.isPlaying && this.isPaused) {
      if (this.player.isChargingJump) {
        this.player.clearJumpCharge();
      }
      this._syncNetwork(dt);
      const partnerHere = !!(this.remotePlayer && this.remoteArea === this.currentArea);
      this._updateWarpPartnerVisibility();
      if (this.remotePlayer) {
        this.remotePlayer.group.visible = partnerHere;
        if (!partnerHere) this.remotePlayer.dropShadow.visible = false;
      }
      if (this.currentArea === 'castle') {
        this.castleInterior.updateFloorVisibility(this.camera.position, this.camLookTarget);
      } else if (this.currentArea === 'sun_moon') {
        this.sunMoonSpace.updateDoorVisibility(this.camera.position, this.camLookTarget, dt);
      }
      if (partnerHere) {
        const rShadow = this._getCurrentShadowInfo(
          this.remotePlayer.position.x,
          this.remotePlayer.position.y,
          this.remotePlayer.position.z
        );
        this.remotePlayer.updateRemoteVisuals(
          dt,
          rShadow,
          this.remotePlayer.isRidingPartner ? this.player.position : null
        );
      }
      if (this.currentArea === 'castle') {
        this.castleInterior.update(
          dt,
          this.player.position,
          partnerHere ? this.remotePlayer.position : null,
          this.player,
          this.remotePlayer,
          partnerHere
        );
        if (this.castleInterior.isFloorHidden) {
          this.player.dropShadow.visible = false;
          if (this.remotePlayer) this.remotePlayer.dropShadow.visible = false;
        }
      } else if (this.currentArea === 'rain_land' || this.currentArea === 'mini_magicBroom') {
        this.rainLand.syncReflections(this.player, this.remotePlayer, partnerHere);
      }
      this.ui.updateChatBubbles();
    } else if (!this.isPlaying) {
      this.camYaw += dt * 0.045;
      this.player.facingYaw = this.camYaw;
      this.world.updateChunks(this.player.position, dt);
      this.world.updateAndCollectCoins(this.player.position, this.player.radius, dt, false);
      const shadowInfo = this.world.getShadowGroundInfo(
        this.player.position.x,
        this.player.position.y,
        this.player.position.z
      );
      this.player.updateVisuals(dt, shadowInfo);
      this._tmpCutsceneQuat1.setFromAxisAngle(this._tmpAxisY, this.camYaw);
      this._tmpCutsceneQuat2.setFromAxisAngle(this._tmpAxisX, -0.32);
      this._tmpCutsceneQuat1.multiply(this._tmpCutsceneQuat2);
      this.player.rollQuat.copy(this._tmpCutsceneQuat1);
      this.player.rollHolder.quaternion.copy(this._tmpCutsceneQuat1);
      this._updateCamera(dt);
      this.titleLogo3d.update(dt);
    }

    this.renderer.render(this._getActiveScene(), this.camera);
    if (!this.isPlaying) {
      this.titleLogo3d.render(this.renderer);
    }
  }

  _updateGame(dt) {
    if (this.beanstalkCutscene.active) {
      this._updateBeanstalkCutscene(dt);
      return;
    }

    if (this.currentArea === 'sun_moon' && this.sunMoonSpace && this.sunMoonSpace.swapEvent.active) {
      this.controls.consumeCameraDelta();
      this.controls.consumeJump();
      this.controls.consumeJumpRelease();
      this.player.clearJumpCharge();

      const partnerHere = !!(this.remotePlayer && this.remoteArea === this.currentArea);
      this._updateWarpPartnerVisibility();
      if (this.remotePlayer) {
        this.remotePlayer.group.visible = partnerHere;
        if (partnerHere) {
          const rShadow = this._getCurrentShadowInfo(
            this.remotePlayer.position.x,
            this.remotePlayer.position.y,
            this.remotePlayer.position.z
          );
          this.remotePlayer.updateRemoteVisuals(
            dt,
            rShadow,
            this.remotePlayer.isRidingPartner ? this.player.position : null
          );
        } else {
          this.remotePlayer.dropShadow.visible = false;
        }
      }

      const shadowInfo = this._getCurrentShadowInfo(
        this.player.position.x,
        this.player.position.y,
        this.player.position.z
      );
      this.player.updateVisuals(dt, shadowInfo);

      const finished = this.sunMoonSpace.updateSwapCutscene(
        dt,
        this.camera,
        this.camLookTarget,
        this.player,
        this.sound
      );
      if (finished) {
        this.camYaw = 0;
        this.camPitch = 0.22;
      }

      this._syncNetwork(dt);
      this.ui.updateChatBubbles();
      return;
    }

    this.ui.updateTimers(
      dt,
      this.isStarAsking ||
        this.isShopAsking ||
        this.isPinkAsking ||
        this.isRainCloudAsking ||
        this.isRainExitAsking ||
        this.isWhiteMagicAsking ||
        this.isWhiteBroomTransitionReady ||
        this.whiteBroomClearTalk ||
        this.isGiantRedAsking ||
        this.isSunMoonAsking ||
        this.giantRaceResultTalk.active ||
        this.whiteTalk.active ||
        this.rainStarTalk.active ||
        this.rainHeartTalk.active ||
        (this.currentArea === 'mini_magicBroom' && this.miniMagicBroom && this.miniMagicBroom.runState === 'intro')
    );
    this.physics.updateCooldowns(dt);
    if (this.areaPortalCooldown > 0) this.areaPortalCooldown -= dt;
    if (this.giantRedTalkCooldown > 0) this.giantRedTalkCooldown -= dt;
    if (this.sunMoonTalkCooldown > 0) this.sunMoonTalkCooldown -= dt;

    const partnerHere = !!(this.remotePlayer && this.remoteArea === this.currentArea);
    this._updateWarpPartnerVisibility();

    if (this.currentArea !== 'sky' && this.gameMode === 'host' && this.network.isConnected) {
      const refPos = this.remotePlayer && this.remoteArea === 'sky'
        ? this.remotePlayer.position
        : this.world.castleIsland.position;
      this.world.updateChunks(refPos, dt, false, null, null, null);
    }

    if (
      this.currentArea !== 'giant_island' &&
      this.gameMode === 'host' &&
      this.network.isConnected &&
      this.remotePlayer &&
      this.remoteArea === 'giant_island'
    ) {
      this._ensureGiantIsland().update(dt, this.remotePlayer.position, false, null, this.sound, false);
    }

    // ミニゲーム「まほうのほうき」専用更新ループ
    if (this.currentArea === 'mini_magicBroom') {
      if (this.remotePlayer) {
        this.remotePlayer.group.visible = false;
        this.remotePlayer.dropShadow.visible = false;
      }

      this.rainLand.update(dt, this.player.position, null, false, false, this.player.radius);

      const res = this.miniMagicBroom.update(dt, this.player, this.controls, this.sound);
      if (res.runState === 'intro') {
        this.ui.hideBroomUI();
      } else {
        const t = Math.max(0, res.elapsedTime || 0);
        const mins = Math.floor(t / 60);
        const secs = Math.floor(t % 60);
        const cs = Math.floor((t * 100) % 100);
        const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
        this.ui.updateBroomUI(res.currentRings, res.totalRings, timeStr, res.runState === 'flying');
      }

      this.miniMagicBroom.updateCamera(this.camera, this.camLookTarget, this.player, this.controls, dt);
      this.rainLand.syncReflections(this.player, null, false);

      if (res.finishReady) {
        this._returnToRainLandFromBroom(true);
      }

      this._syncNetwork(dt);
      this.ui.updateChatBubbles();
      return;
    }

    // ミニゲーム「マジカルフライグランプリ」専用更新ループ
    if (this.currentArea === 'mini_magicalGrandPrix') {
      if (this.remotePlayer) {
        this.remotePlayer.group.visible = false;
        this.remotePlayer.dropShadow.visible = false;
      }

      const res = this.miniMagicalGrandPrix.update(dt, this.player, this.controls, this.sound);
      const timeStr = this.miniMagicalGrandPrix.formatTime(res.elapsedTime);

      if (res.runState === 'intro') {
        this.ui.hideRaceCenterBanner();
      } else if (res.runState === 'countdown') {
        this.ui.updateGrandPrixUI(0, res.totalRings, timeStr, 8, false, false);
        this.ui.showRaceCenterBanner(res.countdownText, 'count', '');
      } else if (res.runState === 'racing') {
        this.ui.updateGrandPrixUI(res.currentRings, res.totalRings, timeStr, res.rank, true, true);
        if (res.countdownText) {
          this.ui.showRaceCenterBanner(res.countdownText, 'start', '');
        } else {
          this.ui.hideRaceCenterBanner();
        }
      } else if (res.runState === 'goal_result') {
        this.ui.updateGrandPrixUI(res.totalRings, res.totalRings, timeStr, res.finalRank, false, false);
        this.ui.hideRaceCenterBanner();
      }

      if (res.respawning) {
        this.ui.setRespawnFlash(true);
        setTimeout(() => {
          this.ui.setRespawnFlash(false);
        }, 180);
      }

      if (res.justGoal) {
        const rec = this.miniMagicalGrandPrix.record;
        const bestTimeStr = rec.bestTime ? this.miniMagicalGrandPrix.formatTime(rec.bestTime) : null;
        this.ui.showGrandPrixResult(
          res.finalRank,
          timeStr,
          rec.bestRank,
          bestTimeStr,
          res.isNewBestTime || res.isNewBestRank,
          res.standings || []
        );
      } else if (res.runState === 'goal_result' && res.standings) {
        this.ui.updateGrandPrixResultStandings(res.standings);
      }

      this.miniMagicalGrandPrix.updateCamera(this.camera, this.camLookTarget, this.player, this.controls, dt);
      this._syncNetwork(dt);
      this.ui.updateChatBubbles();
      return;
    }

    // ミニゲーム「スカイスライダー」専用更新ループ
    if (this.currentArea === 'mini_skySlider') {
      const camD = this.controls.consumeCameraDelta();
      if (this.miniSkySlider.runState === 'goal_walk') {
        this.sliderCamYawOffset -= camD.x * 0.0055;
      } else {
        this.sliderCamYawOffset = THREE.MathUtils.clamp(
          this.sliderCamYawOffset - camD.x * 0.0055,
          -1.6,
          1.6
        );
      }
      this.sliderCamPitchOffset = THREE.MathUtils.clamp(
        this.sliderCamPitchOffset + camD.y * 0.0045,
        -0.25,
        0.75
      );

      if (this.remotePlayer) {
        this.remotePlayer.group.visible = partnerHere;
        if (partnerHere) {
          const rShadow = this._getCurrentShadowInfo(
            this.remotePlayer.position.x,
            this.remotePlayer.position.y,
            this.remotePlayer.position.z
          );
          this.remotePlayer.updateRemoteVisuals(dt, rShadow, null);
        } else {
          this.remotePlayer.dropShadow.visible = false;
        }
      }

      const res = this.miniSkySlider.update(
        dt,
        this.player,
        this.controls,
        this.sound,
        (name) => this.sendSe(name)
      );

      this.ui.updateSliderTimerValue(
        this.miniSkySlider.formatTime(res.elapsedTime),
        res.justFinished ? true : null
      );
      if (res.gotSky > 0) {
        this.addSky(res.gotSky);
        this.sound.playCoin();
      }
      if (res.justFinished) {
        this.ui.showToast(`ゴール！ タイム ${this.miniSkySlider.formatTime(res.elapsedTime)}`, 3.5);
      }

      this.miniSkySlider.updateCamera(
        this.camera,
        this.camLookTarget,
        this.player,
        dt,
        this.sliderCamYawOffset,
        this.sliderCamPitchOffset
      );

      if ((res.courseOut || res.enteredGoalPortal) && !this.isAreaTransitioning && this.areaPortalCooldown <= 0) {
        this._returnToCastleFromSlider();
      }

      this._syncNetwork(dt);
      this.ui.updateChatBubbles();
      return;
    }

    // ミニゲーム「フライコンテスト」専用更新ループ
    if (this.currentArea === 'mini_flyContest') {
      const camD = this.controls.consumeCameraDelta();
      this.miniFlyContest.camYawOffset = THREE.MathUtils.clamp(
        this.miniFlyContest.camYawOffset - camD.x * 0.0055,
        -1.2,
        1.2
      );
      this.miniFlyContest.camPitchOffset = THREE.MathUtils.clamp(
        this.miniFlyContest.camPitchOffset + camD.y * 0.0045,
        -0.35,
        0.85
      );

      if (this.remotePlayer) {
        this.remotePlayer.group.visible = false;
        this.remotePlayer.dropShadow.visible = false;
      }

      const res = this.miniFlyContest.update(
        dt,
        this.player,
        this.controls,
        this.physics,
        this.sound,
        (name) => this.sendSe(name)
      );

      this.ui.updateFlyHud(
        this.miniFlyContest.formatDistance(res.distance),
        res.airJumpsLeft,
        res.maxAirJumps
      );
      if (res.gotSky > 0) {
        this.addSky(res.gotSky);
        this.sound.playCoin();
      }
      if (res.justFinished) {
        this.ui.showFlyResult(
          this.miniFlyContest.formatDistance(res.distance),
          this.miniFlyContest.isNewRecord
        );
      }

      this.miniFlyContest.updateCamera(this.camera, this.camLookTarget, this.player, dt);

      if (res.shouldReturnCastle && !this.isAreaTransitioning && this.areaPortalCooldown <= 0) {
        this._returnToCastleFromFlyContest();
      }

      this._syncNetwork(dt);
      this.ui.updateChatBubbles();
      return;
    }

    // ミニゲーム「ピンボールパニック」専用更新ループ
    if (this.currentArea === 'mini_pinball') {
      this.controls.consumeCameraDelta();

      if (this.remotePlayer) {
        this.remotePlayer.group.visible = false;
        this.remotePlayer.dropShadow.visible = false;
      }

      const res = this.miniPinball.update(
        dt,
        this.player,
        this.controls,
        this.sound
      );

      this.ui.updatePinballUI(
        this.miniPinball.formatScore(res.score),
        res.combo,
        res.multiplier,
        res.isNight,
        res.runState,
        res.chargeRatio,
        res.weather,
        res.weatherTimeLeft
      );

      if (res.gotSky > 0) {
        this.addSky(res.gotSky);
      }
      if (res.eventBanner) {
        this.ui.showPinballEventPop(res.eventBanner.text, res.eventBanner.type);
      }
      if (res.justGoal) {
        this.ui.showPinballResult(
          this.miniPinball.formatScore(res.score),
          res.isNewRecord
        );
      }
      if (res.showChoices) {
        this.ui.showPinballResultChoices();
      }

      this.miniPinball.updateCamera(this.camera, this.camLookTarget, this.player, dt);

      this._syncNetwork(dt);
      this.ui.updateChatBubbles();
      return;
    }

    // ミニゲーム「とうめいかくれんぼ」専用更新ループ
    if (this.currentArea === 'mini_hideSeek') {
      const camD = this.controls.consumeCameraDelta();
      if (this.miniHideSeek.runState !== 'selecting') {
        this.miniHideSeek.camYaw -= camD.x * 0.0055;
        this.miniHideSeek.camPitch = THREE.MathUtils.clamp(
          this.miniHideSeek.camPitch + camD.y * 0.0045,
          -0.55,
          1.15
        );
      }

      if (this.remotePlayer) {
        this.remotePlayer.group.visible = false;
        this.remotePlayer.dropShadow.visible = false;
      }

      const prevRunState = this.miniHideSeek.runState;
      const res = this.miniHideSeek.update(
        dt,
        this.player,
        this.controls,
        this.physics,
        this.sound
      );

      if (
        prevRunState !== res.runState ||
        res.pickedSunglasses ||
        res.autoSunglassesOff ||
        res.justFinished
      ) {
        this._syncWingsButtonAndEquip();
      }

      if (res.runState === 'selecting') {
        this.ui.hideRaceCenterBanner();
      } else {
        if (res.runState === 'countdown') {
          this.ui.showRaceCenterBanner(res.countdownText, 'count', '');
        } else if (res.runState === 'playing' && res.countdownText) {
          this.ui.showRaceCenterBanner(res.countdownText, 'start', '');
        } else {
          this.ui.hideRaceCenterBanner();
        }

        this.ui.updateHideSeekUI(
          res.timeLeft,
          res.foundCount,
          res.gaugeRatio,
          res.sunglassesOn,
          res.runState === 'playing'
        );
      }

      if (res.fellOut) {
        this.ui.setRespawnFlash(true);
        setTimeout(() => {
          this.ui.setRespawnFlash(false);
        }, 180);
      }

      if (res.justFinished) {
        this.ui.showHideSeekResult(res.foundCount, res.isNewRecord);
      }

      this.miniHideSeek.updateCamera(this.camera, this.camLookTarget, this.player, dt);

      this._syncNetwork(dt);
      this.ui.updateChatBubbles();
      return;
    }

    // ミニゲーム「デカまいまいレース」専用更新ループ
    if (this.currentArea === 'mini_giantRace') {
      this.controls.consumeCameraDelta();

      if (this.remotePlayer) {
        this.remotePlayer.group.visible = false;
        this.remotePlayer.dropShadow.visible = false;
      }

      const res = this.miniGiantRace.update(
        dt,
        this.player,
        this.controls,
        this.physics,
        this.sound
      );

      if (res.runState === 'intro_dialogue') {
        this.ui.setRaceControlsMode(true, false, false);
        this.ui.updateRaceHud(6);
        this.ui.showDialogue(
          '虹をわたって一周して、またこの島に戻ってくるんだよぉ',
          0,
          'giant_red',
          false,
          'うん',
          'またこんど',
          false
        );
        this.ui.hideRaceCenterBanner();
      } else if (res.runState === 'countdown') {
        this.ui.hideDialogue();
        this.ui.setRaceControlsMode(true, false, false);
        this.ui.updateRaceHud(6);
        this.ui.showRaceCenterBanner(res.countdownText, 'count', '');
      } else if (res.runState === 'racing') {
        this.ui.hideDialogue();
        this.ui.setRaceControlsMode(true, true, true);
        this.ui.updateRaceHud(res.rank);
        if (res.countdownText) {
          this.ui.showRaceCenterBanner(res.countdownText, 'start', '');
        } else {
          this.ui.hideRaceCenterBanner();
        }
      } else if (res.runState === 'goal_result') {
        this.ui.hideDialogue();
        this.ui.setRaceControlsMode(true, false, false);
        this.ui.updateRaceHud(res.finalRank);
        this.ui.showRaceCenterBanner(
          `${res.finalRank}位！`,
          'goal',
          res.finalRank === 1 ? '1位 ゆうしょう！' : 'ゴール！'
        );
      }

      if (res.needAllCloudsToast) {
        this.ui.showToast('すべての雲を通ってからゴールしてね！', 2.4);
      }

      if (res.fellCheckPoint) {
        this.ui.setRespawnFlash(true);
        setTimeout(() => {
          this.ui.setRespawnFlash(false);
        }, 180);
      }

      this.miniGiantRace.updateCamera(this.camera, this.camLookTarget, this.player, dt);

      if (res.shouldReturnGiantIsland && !this.isAreaTransitioning && this.areaPortalCooldown <= 0) {
        this._returnToGiantIslandFromRace(res.finalRank);
      }

      this._syncNetwork(dt);
      this.ui.updateChatBubbles();
      return;
    }

    const minPitch = -0.78;
    const camD = this.controls.consumeCameraDelta();
    this.camYaw -= camD.x * 0.0055;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + camD.y * 0.0045, minPitch, 1.15);

    let giantRes = null;
    let rainLandRes = null;
    if (this.currentArea === 'sky') {
      this.world.updateChunks(
        this.player.position,
        dt,
        this.gameMode === 'guest' && this.network.isConnected,
        this.remoteHeartState,
        this.remoteStarState,
        partnerHere ? this.remotePlayer.position : null
      );
    } else if (this.currentArea === 'giant_island') {
      giantRes = this.giantIsland.update(
        dt,
        this.player.position,
        this.gameMode === 'guest' && this.network.isConnected,
        this.remoteGiantState,
        this.sound,
        !this.isRespawning && !this.isAreaTransitioning && !this.giantIntro.active
      );
    } else if (this.currentArea === 'rain_land') {
      rainLandRes = this.rainLand.update(
        dt,
        this.player.position,
        partnerHere ? this.remotePlayer.position : null,
        this.player.hasSunglassesEquipped,
        !this.isRespawning && !this.isAreaTransitioning,
        this.player.radius
      );
    } else if (this.currentArea === 'sun_moon') {
      this.sunMoonSpace.update(dt, this.player.position, partnerHere ? this.remotePlayer.position : null);
    }

    const prevRiding = this.player.isRidingPartner;

    if (this.remotePlayer) {
      this.remotePlayer.group.visible = partnerHere;
      if (partnerHere) {
        const rShadow = this._getCurrentShadowInfo(
          this.remotePlayer.position.x,
          this.remotePlayer.position.y,
          this.remotePlayer.position.z
        );
        this.remotePlayer.updateRemoteVisuals(
          dt,
          rShadow,
          this.remotePlayer.isRidingPartner ? this.player.position : null
        );
      } else {
        this.remotePlayer.dropShadow.visible = false;
        this.player.isRidingPartner = false;
      }
    } else {
      this.player.isRidingPartner = false;
    }

    const isTalkLocked =
      (this.currentArea === 'giant_island' && this.giantRaceResultTalk.active) ||
      (this.currentArea === 'sun_moon' && this.isSunMoonAsking) ||
      (this.currentArea === 'rain_land' &&
        (this.whiteTalk.active || this.rainStarTalk.active || this.rainHeartTalk.active || this.whiteBroomClearTalk));
    const rawMove = this.controls.getMoveVector();
    const move = isTalkLocked ? { x: 0, y: 0 } : rawMove;
    const inputMag = isTalkLocked ? 0 : Math.min(1, Math.hypot(move.x, move.y));
    const rawJumpPressed = this.controls.consumeJump();
    const rawJumpReleased = this.controls.consumeJumpRelease();
    const jumpPressed = isTalkLocked ? false : rawJumpPressed;
    const jumpReleased = isTalkLocked ? false : rawJumpReleased;
    const isJumpHolding = isTalkLocked ? false : this.controls.isJumpHolding();

    let giantCollisionRes = null;
    let rainCollisionRes = null;
    let touchedTransparent = false;

    if (this.currentArea === 'giant_island' && this.giantIntro.active) {
      this.player.jumpBufferTimer = 0;
      this.player.clearJumpCharge();

      this.giantIntro.timer += dt;
      const gi = this.giantIntro;
      const rawT = Math.min(1.0, gi.timer / gi.duration);
      const elapsed = rawT * gi.duration;

      const x = THREE.MathUtils.lerp(gi.startPos.x, gi.landPos.x, rawT);
      const z = THREE.MathUtils.lerp(gi.startPos.z, gi.landPos.z, rawT);
      const y = gi.startPos.y + gi.vy0 * elapsed - 0.5 * gi.gravity * elapsed * elapsed;
      const vy = gi.vy0 - gi.gravity * elapsed;
      const vx = (gi.landPos.x - gi.startPos.x) / gi.duration;
      const vz = (gi.landPos.z - gi.startPos.z) / gi.duration;

      this.player.position.set(x, y, z);
      this.player.velocity.set(vx, vy, vz);
      this.player.isGrounded = false;
      if (vy < -2.0) {
        this.player.setExpression('fall');
      } else {
        this.player.setExpression('jump');
      }

      if (rawT >= 1.0) {
        this.giantIntro.active = false;
        this.player.position.copy(gi.landPos);
        this.player.velocity.set(vx * 0.25, 0, vz * 0.25);
        this.player.isGrounded = true;
        this.player.airJumpsLeft = this.player.getMaxAirJumps();
        this.player.triggerSquash(0.66);
        this.player.setExpression('land', 0.28);
        this.sound.playLand();
        this.sendSe('land');
      }
    } else {
      if (jumpPressed) {
        this.player.jumpBufferTimer = 0.14;
      } else if (this.player.jumpBufferTimer > 0) {
        this.player.jumpBufferTimer -= dt;
      }

      if (this.player.isRidingPartner && partnerHere) {
        this.player.clearJumpCharge();
        if (this.player.jumpBufferTimer > 0) {
          this.player.isRidingPartner = false;
          this.physics.setRideCooldown(0.28);
          this.player.velocity.y = this.player.hasWingsEquipped ? 13.8 : 14.5;
          this.player.isGrounded = false;
          this.player.groundCloud = null;
          this.player.airJumpsLeft = this.player.getMaxAirJumps();
          this.player.jumpBufferTimer = 0;
          this.player.coyoteTimer = 0;
          this.player.triggerSquash(1.38);
          this.player.setExpression('jump', 0.4);
          if (this.player.hasWingsEquipped) {
            this.player.triggerWingFlap();
            this.sound.playWingFlap();
            this.sendSe('wing');
          } else {
            this.sound.playJump();
            this.sendSe('jump');
          }
        } else if (inputMag > 0.06) {
          this.player.isRidingPartner = false;
          this.physics.setRideCooldown(0.28);
        } else {
          const rp = this.remotePlayer.position;
          this.player.position.set(rp.x, rp.y + this.player.radius + this.remotePlayer.radius - 0.04, rp.z);
          this.player.velocity.set(0, 0, 0);
          this.player.isGrounded = true;
          this.player.coyoteTimer = 0.12;
          this.player.airJumpsLeft = this.player.getMaxAirJumps();
        }
      }

      if (this.currentArea === 'giant_island' && this.player.isGrounded && this._ridingGiantMaimai) {
        this.player.position.add(this._ridingGiantMaimai.deltaPos);
      }

      if (!this.player.isRidingPartner) {
        const isGummyActive =
          !!this.ownedItems.superball_gummy &&
          (this.currentArea === 'sky' ||
            this.currentArea === 'castle' ||
            this.currentArea === 'sun_moon' ||
            this.currentArea === 'giant_island' ||
            this.currentArea === 'rain_land');

        const moveRes = this.physics.stepMovement(
          this.player,
          move,
          inputMag,
          this.camYaw,
          dt,
          this.sound,
          (name) => this.sendSe(name),
          this.currentArea === 'sky',
          {
            enabled: isGummyActive,
            isJumpHolding,
            jumpReleased
          }
        );
        if (moveRes && moveRes.didDoubleJump && this.network.isConnected) {
          this.network.send({ type: 'dj' });
        }
        if (moveRes && moveRes.superJumpType && this.network.isConnected) {
          this.network.send({ type: 'sj', max: moveRes.superJumpType === 'max' ? 1 : 0 });
        }

        const wasGrounded = this.player.isGrounded;
        this.player.isGrounded = false;
        this.player.groundCloud = null;
        this._ridingGiantMaimai = null;

        if (this.currentArea === 'castle') {
          const hit = this.castleInterior.resolveCollisions(
            this.player.position,
            this.player.velocity,
            this.player.radius
          );
          if (hit.hitGround) {
            this.player.isGrounded = true;
            this.player.airJumpsLeft = this.player.getMaxAirJumps();
            if (!wasGrounded && hit.hardLandingVn < -4.5) {
              this.player.triggerSquash(0.66);
              this.player.setExpression('land', 0.25);
              this.sound.playLand();
              this.sendSe('land');
            }
          }
        } else if (this.currentArea === 'sun_moon') {
          const hit = this.sunMoonSpace.resolveCollisions(
            this.player.position,
            this.player.velocity,
            this.player.radius
          );
          if (hit.hitGround) {
            this.player.isGrounded = true;
            this.player.airJumpsLeft = this.player.getMaxAirJumps();
            if (!wasGrounded && hit.hardLandingVn < -4.5) {
              this.player.triggerSquash(0.66);
              this.player.setExpression('land', 0.25);
              this.sound.playLand();
              this.sendSe('land');
            }
          }
        } else if (this.currentArea === 'giant_island') {
          giantCollisionRes = this.giantIsland.resolveCollisions(
            this.player.position,
            this.player.velocity,
            this.player.radius,
            wasGrounded,
            this.sound,
            (name) => this.sendSe(name)
          );
          if (giantCollisionRes.hitGround) {
            this.player.isGrounded = true;
            this.player.airJumpsLeft = this.player.getMaxAirJumps();
            this._ridingGiantMaimai = giantCollisionRes.rodeMaimai || null;
            if (!wasGrounded && giantCollisionRes.hardLandingVn < -4.5) {
              this.player.triggerSquash(0.66);
              this.player.setExpression('land', 0.25);
              this.sound.playLand();
              this.sendSe('land');
            }
          }
        } else if (this.currentArea === 'rain_land') {
          rainCollisionRes = this.rainLand.resolveCollisions(
            this.player.position,
            this.player.velocity,
            this.player.radius
          );
          if (rainCollisionRes.hitGround) {
            this.player.isGrounded = true;
            this.player.airJumpsLeft = this.player.getMaxAirJumps();
            if (!wasGrounded && rainCollisionRes.hardLandingVn < -4.5) {
              this.player.triggerSquash(0.66);
              this.player.setExpression('land', 0.25);
              this.sound.playLand();
              this.sendSe('land');
            }
          }
        } else {
          this.physics.resolveWorldCollisions(
            this.player,
            this.world,
            this.sound,
            (name) => this.sendSe(name),
            wasGrounded
          );
          if (this.world.transparentBuddy) {
            touchedTransparent = this.world.transparentBuddy.resolveCollision(
              this.player.position,
              this.player.velocity,
              this.player.radius,
              this.player.hasSunglassesEquipped
            );
          }
        }

        if (partnerHere) {
          this.physics.resolvePlayerInteraction(
            this.player,
            this.remotePlayer,
            this.sound,
            (name) => this.sendSe(name),
            wasGrounded
          );
        }
      }
    }

    if (partnerHere && this.remotePlayer.isRidingPartner) {
      const rShadow = this._getCurrentShadowInfo(
        this.remotePlayer.position.x,
        this.remotePlayer.position.y,
        this.remotePlayer.position.z
      );
      this.remotePlayer.updateRemoteVisuals(0, rShadow, this.player.position);
    }

    if (this.currentArea === 'sun_moon') {
      const nearCelestial =
        !this.isRespawning &&
        !this.isAreaTransitioning &&
        !this.sunMoonSpace.swapEvent.active &&
        this.sunMoonSpace.isPlayerNearCelestial(this.player.position);

      if (
        nearCelestial &&
        !this.isTouchingSunMoon &&
        !this.isSunMoonAsking &&
        this.sunMoonTalkCooldown <= 0
      ) {
        this.isTouchingSunMoon = true;
        this.isSunMoonAsking = true;
        this.sunMoonTalkPhase = 1;
        this.controls.reset();
        this.player.clearJumpCharge();
        this.player.velocity.x = 0;
        this.player.velocity.z = 0;
        this.player.facingYaw = Math.atan2(
          this.sunMoonSpace.celestialAnchor.x - this.player.position.x,
          this.sunMoonSpace.celestialAnchor.z - this.player.position.z
        );
        this.player.setExpression('happy', 1.4);

        const isMoonNow = this.sunMoonSpace.isNight;
        if (isMoonNow) {
          this.sound.playHeartGreet();
          this.ui.showDialogue(
            'こんばんは。\nわたしは　月。\n夜を作るのがわたしのしごとなの。',
            0,
            'moon',
            false,
            'うん',
            'またこんど',
            true
          );
        } else {
          this.sound.playStarGreet();
          this.ui.showDialogue(
            'こんにちは。\nわたしは　たいよう。\n昼を作るのがわたしのしごとなんだ。',
            0,
            'sun',
            false,
            'うん',
            'またこんど',
            true
          );
        }
      } else if (
        this.isTouchingSunMoon &&
        !this.isSunMoonAsking &&
        (this.player.position.z > -7.2 || Math.abs(this.player.position.x) > 8.8)
      ) {
        this.isTouchingSunMoon = false;
      }

      if (
        !this.isAreaTransitioning &&
        !this.isSunMoonAsking &&
        this.areaPortalCooldown <= 0 &&
        this.sunMoonSpace.isPlayerInExitDoor(this.player.position)
      ) {
        this._exitSunMoonSpaceToCastle();
      }
    }

    if (this.currentArea === 'rain_land') {
      if (rainLandRes && rainLandRes.gotSky > 0) {
        this.addSky(rainLandRes.gotSky);
        this.sound.playCoin();
        this.player.setExpression('happy', 0.45);
      }

      if (rainLandRes && rainLandRes.fellOut && !this.isRespawning && !this.isAreaTransitioning) {
        this.isRespawning = true;
        this.ui.setRespawnFlash(true);
        this.sound.playRespawn();
        this.sendSe('respawn');
        setTimeout(() => {
          const startPos = this.rainLand.getStartPosition(this.player.radius);
          this.player.resetTo(startPos);
          this.ui.setRespawnFlash(false);
          this.isRespawning = false;
        }, 240);
      }

      const anyRainTalkBusy =
        this.whiteTalk.active ||
        this.rainStarTalk.active ||
        this.rainHeartTalk.active ||
        this.isWhiteMagicAsking ||
        this.isWhiteBroomTransitionReady ||
        this.whiteBroomClearTalk ||
        this.isRainExitAsking ||
        this.isRespawning ||
        this.isAreaTransitioning;

      const whiteBuddy = this.rainLand.whiteBuddy;
      if (whiteBuddy) {
        const distWhite = this.player.position.distanceTo(whiteBuddy.group.position);
        const touchedWhite =
          (rainCollisionRes && rainCollisionRes.touchedWhite) ||
          distWhite <= whiteBuddy.radius + this.player.radius + 0.55;

        if (touchedWhite && !this.isTouchingWhite && !anyRainTalkBusy) {
          this.isTouchingWhite = true;
          whiteBuddy.setTalking(true);
          whiteBuddy.setExpression('happy', 6.0);
          this.player.setExpression('happy', 1.4);
          this.sound.playHeartGreet();

          const hasBroomKeyword =
            typeof this.player.chatText === 'string' &&
            this.player.chatText.includes('まほうのほうき');

          if (hasBroomKeyword) {
            this.isWhiteMagicAsking = true;
            this.ui.showDialogue(
              'ん？まほうのほうきを\n使えるようになりたいのか？',
              0,
              'white',
              true,
              'うん',
              'またこんど',
              false
            );
          } else {
            this.whiteTalk.active = true;
            this.whiteTalk.index = 0;
            this.ui.showDialogue(
              this.whiteTalk.lines[0],
              0,
              'white',
              false,
              'うん',
              'またこんど',
              true
            );
          }
        } else if (this.isTouchingWhite && distWhite > whiteBuddy.radius + this.player.radius + 3.0) {
          this.isTouchingWhite = false;
          if (this.isWhiteMagicAsking) {
            this.isWhiteMagicAsking = false;
            whiteBuddy.setTalking(false);
            whiteBuddy.setExpression('normal');
            this.ui.hideDialogue();
          }
          if (this.whiteTalk.active) {
            this.whiteTalk.active = false;
            this.whiteTalk.index = 0;
            whiteBuddy.setTalking(false);
            whiteBuddy.setExpression('normal');
            this.ui.hideDialogue();
          }
        }
      }

      const rainStar = this.rainLand.starBuddy;
      if (rainStar) {
        const distStar = this.player.position.distanceTo(rainStar.position);
        const touchStarRange = rainStar.radius + this.player.radius + 0.9;
        if (distStar <= touchStarRange && !this.isTouchingRainStar && !anyRainTalkBusy) {
          this.isTouchingRainStar = true;
          this.rainStarTalk.active = true;
          this.rainStarTalk.index = 0;
          this.rainLand.starTalking = true;
          this.player.setExpression('happy', 1.2);
          this.sound.playStarGreet();
          this.ui.showDialogue(
            this.rainStarTalk.lines[0],
            0,
            'star',
            false,
            'うん',
            'またこんど',
            true
          );
        } else if (
          this.isTouchingRainStar &&
          !this.rainStarTalk.active &&
          distStar > rainStar.radius + this.player.radius + 3.2
        ) {
          this.isTouchingRainStar = false;
        }
      }

      const rainHeart = this.rainLand.heartBuddy;
      if (rainHeart) {
        const distHeart = this.player.position.distanceTo(rainHeart.group.position);
        if (distHeart <= 2.5 && !this.isTouchingRainHeart && !anyRainTalkBusy) {
          this.isTouchingRainHeart = true;
          this.rainHeartTalk.active = true;
          this.rainHeartTalk.index = 0;
          this.rainLand.heartTalking = true;
          this.player.setExpression('happy', 1.2);
          this.sound.playHeartGreet();
          this.ui.showDialogue(
            this.rainHeartTalk.lines[0],
            0,
            'heart',
            false,
            'うん',
            'またこんど',
            true
          );
        } else if (this.isTouchingRainHeart && !this.rainHeartTalk.active && distHeart > 4.2) {
          this.isTouchingRainHeart = false;
        }
      }

      const inLight =
        !this.isRespawning &&
        !this.isAreaTransitioning &&
        this.areaPortalCooldown <= 0 &&
        this.rainLand.isPlayerInExitLight(this.player.position);

      if (inLight) {
        if (!this.isTouchingRainExit && !this.whiteTalk.active && !this.rainStarTalk.active && !this.rainHeartTalk.active && !this.whiteBroomClearTalk) {
          this.isTouchingRainExit = true;
          this.isRainExitAsking = true;
          this.sound.playClick();
          this.ui.showDialogue('レインランドから出る？', 0, 'narration', true, 'うん', 'またこんど');
        }
      } else {
        if (this.isTouchingRainExit) {
          this.isTouchingRainExit = false;
        }
        if (this.isRainExitAsking) {
          this.isRainExitAsking = false;
          this.ui.hideDialogue();
        }
      }
    }

    if (this.currentArea === 'giant_island') {
      const redGiant = this.giantIsland.giantMaimais[0];
      if (redGiant) {
        const distRed = this.player.position.distanceTo(redGiant.position);
        const touchRange = redGiant.radius + this.player.radius + 0.22;
        const touchedRed =
          (giantCollisionRes && giantCollisionRes.touchedMaimai === redGiant) ||
          distRed <= touchRange;

        if (
          touchedRed &&
          !this.isTouchingGiantRed &&
          !this.giantRaceResultTalk.active &&
          !this.giantIntro.active &&
          !this.isRespawning &&
          !this.isAreaTransitioning &&
          this.giantRedTalkCooldown <= 0
        ) {
          this.isTouchingGiantRed = true;
          this.isGiantRedAsking = true;
          this.giantRedTalkPhase = 1;
          redGiant.setTalking(true, this.player.position);
          redGiant.setExpression('happy', 6.0);
          this.player.setExpression('happy', 1.5);
          this.sound.playHeartGreet();
          this.ui.showDialogue(
            'おやぁ、こんな小さなまいまい。\nめずらしいなぁ',
            0,
            'giant_red',
            false,
            'うん',
            'またこんど',
            true
          );
        } else if (this.isTouchingGiantRed && distRed > redGiant.radius + this.player.radius + 3.6) {
          this.isTouchingGiantRed = false;
          if (this.isGiantRedAsking) {
            this.isGiantRedAsking = false;
            this.giantRedTalkPhase = 0;
            redGiant.setTalking(false);
            this.ui.hideDialogue();
          }
        }
      }

      if (giantRes) {
        if (giantRes.gotSky > 0) {
          this.addSky(giantRes.gotSky);
          this.sound.playCoin();
          this.player.setExpression('happy', 0.45);
        }
        if (!this.giantIntro.active && giantRes.fellOut && !this.isAreaTransitioning && this.areaPortalCooldown <= 0) {
          this._exitGiantIslandToWorld();
        }
      }
    }

    if (this.currentArea === 'sky') {
      const gotSky = this.world.updateAndCollectCoins(
        this.player.position,
        this.player.radius,
        dt,
        !this.isRespawning && !this.isAreaTransitioning
      );
      if (gotSky > 0) {
        this.addSky(gotSky);
        this.sound.playCoin();
        this.player.setExpression('happy', 0.45);
      }

      const gotTransparentSky = this.world.updateTransparentFeatures(
        dt,
        this.player.position,
        this.player.radius,
        this.player.hasSunglassesEquipped,
        !this.isRespawning && !this.isAreaTransitioning
      );
      if (gotTransparentSky > 0) {
        this.addSky(gotTransparentSky);
        this.sound.playCoin();
        this.player.setExpression('happy', 0.45);
      }

      const rainCloud = this.world.rainCloud;
      const rainCloudLocalX = rainCloud ? this.player.position.x - rainCloud.position.x : 0;
      const rainCloudLocalY = rainCloud ? this.player.position.y - rainCloud.position.y : 0;
      const rainCloudLocalZ = rainCloud ? this.player.position.z - rainCloud.position.z : 0;
      const rainCloudDistance = Math.hypot(rainCloudLocalX, rainCloudLocalZ);
      const descendingThroughRain =
        !this.isRespawning &&
        !this.isAreaTransitioning &&
        this.currentArea === 'sky' &&
        this.areaPortalCooldown <= 0 &&
        rainCloud &&
        !this.player.isGrounded &&
        this.player.velocity.y < -1.0 &&
        rainCloudDistance <= rainCloud.poolRadius &&
        rainCloudLocalY <= -0.8 &&
        this.player.position.y >= rainCloud.position.y - 24.0;

      if (descendingThroughRain) {
        this._enterRainLand();
      }

      const inRainPuddle =
        !this.isRespawning &&
        !this.isAreaTransitioning &&
        this.areaPortalCooldown <= 0 &&
        this.world.rainCloud &&
        this.world.rainCloud.isPlayerInCenterPuddle(this.player.position);

      if (inRainPuddle) {
        if (!this.isTouchingRainCloud) {
          this.isTouchingRainCloud = true;
          this.isRainCloudAsking = true;
          this.isStarAsking = false;
          this.isPinkAsking = false;
          this.isShopAsking = false;
          this.world.starBuddy.cancelAsking();
          this.sound.playClick();
          this.ui.showDialogue(
            'このあまぐもはレインランドにつながっているようだ。\nレインランドへ行く？',
            0,
            'narration',
            true,
            'うん',
            'またこんど'
          );
        }
      } else {
        if (this.isTouchingRainCloud) {
          this.isTouchingRainCloud = false;
        }
        if (this.isRainCloudAsking) {
          this.isRainCloudAsking = false;
          this.ui.hideDialogue();
        }
      }

      if (this.player.hasSunglassesEquipped) {
        const transparentDist = this.player.position.distanceTo(this.world.transparentBuddy.group.position);
        if (touchedTransparent || transparentDist < 1.55) {
          if (!this.isTouchingTransparent) {
            this.isTouchingTransparent = true;
            this.isStarAsking = false;
            this.isPinkAsking = false;
            this.isRainCloudAsking = false;
            this.world.starBuddy.cancelAsking();
            this.world.transparentBuddy.setExpression('surprised', 4.5);
            this.player.setExpression('happy', 1.2);
            this.sound.playTransparentGreet();
            this.ui.showDialogue('…え !?もしかしてボクのこと見えてる？', 4.5, 'transparent', false);
          }
        } else if (transparentDist > 3.6) {
          this.isTouchingTransparent = false;
        }
      } else {
        this.isTouchingTransparent = false;
      }

      const atCounter = this.world.shopIsland && this.world.shopIsland.isPlayerAtCounter(this.player.position);
      if (atCounter) {
        if (!this.isAtShopCounter && !this.isRespawning && !this.isAreaTransitioning) {
          this.isAtShopCounter = true;
          this.isShopAsking = true;
          this.isStarAsking = false;
          this.isPinkAsking = false;
          this.isRainCloudAsking = false;
          this.world.starBuddy.cancelAsking();
          this.sound.playHeartGreet();
          this.ui.showDialogue('いらっしゃい、買いたいものはある？', 0, 'angel', true, 'かいものする', 'またこんど');
        }
      } else {
        if (this.isShopAsking) {
          this.isShopAsking = false;
          this.ui.hideDialogue();
        }
        this.isAtShopCounter = false;
      }

      const heartDist = this.player.position.distanceTo(this.world.heartBuddy.group.position);
      if (heartDist < 2.4) {
        if (!this.isTouchingHeart) {
          this.isTouchingHeart = true;
          this.isStarAsking = false;
          this.isPinkAsking = false;
          this.isRainCloudAsking = false;
          this.world.starBuddy.cancelAsking();
          this.world.heartBuddy.setExpression('happy', 3.5);
          this.player.setExpression('happy', 1.2);
          this.sound.playHeartGreet();
          this.sendSe('heart');
          this.ui.showDialogue('あ、まいまい！遊びに来てくれたの？', 4.5, 'heart', false);
        }
      } else if (heartDist > 4.2) {
        this.isTouchingHeart = false;
      }

      const purpleDist = this.player.position.distanceTo(this.world.purpleBuddy.anchorPos);
      if (purpleDist < 2.6) {
        if (!this.isTouchingPurple) {
          this.isTouchingPurple = true;
          this.isStarAsking = false;
          this.isPinkAsking = false;
          this.isRainCloudAsking = false;
          this.world.starBuddy.cancelAsking();
          this.world.purpleBuddy.setExpression('happy', 4.5);
          this.player.setExpression('happy', 1.4);
          this.sound.playHeartGreet();
          this.sendSe('heart');
          this.ui.showDialogue(
            'あれ？こんな高いところのぼれるのボクだけだと思ってた。やるね！',
            5.0,
            'purple',
            false
          );
        }
      } else if (purpleDist > 4.4) {
        this.isTouchingPurple = false;
      }

      const pinkDist = this.player.position.distanceTo(this.world.pinkBuddy.anchorPos);
      if (pinkDist < 2.6) {
        if (!this.isTouchingPink) {
          this.isTouchingPink = true;
          this.isStarAsking = false;
          this.isPinkAsking = false;
          this.isRainCloudAsking = false;
          this.world.starBuddy.cancelAsking();
          this.world.pinkBuddy.setExpression('happy', 4.5);
          this.player.setExpression('happy', 1.4);
          this.sound.playHeartGreet();
          this.sendSe('heart');

          if (this.ownedItems.beanstalk_grown) {
            this.isPinkAsking = false;
            const lines = [
              'この豆の木、どこまでつづいているのかしら？',
              '大きな葉っぱは上にのれそうね、でもあんなに高くジャンプできないなぁ'
            ];
            const line = lines[this.pinkDialogueIndex % lines.length];
            this.pinkDialogueIndex = (this.pinkDialogueIndex + 1) % lines.length;
            this.ui.showDialogue(line, 5.5, 'pink', false);
          } else if (this.ownedItems.magic_seed) {
            this.isPinkAsking = true;
            this.ui.showDialogue(
              'あ！それ、しょくぶつのタネ？ここの土にうえてみない？',
              0,
              'pink',
              true,
              'うん',
              'またこんど'
            );
          } else {
            this.isPinkAsking = false;
            this.ui.showDialogue(
              'ここ、何かしょくぶつを育てられそうだよね、なにかちょうどよいタネはないかしら？',
              5.5,
              'pink',
              false
            );
          }
        }
      } else if (pinkDist > 4.4) {
        this.isTouchingPink = false;
        if (this.isPinkAsking) {
          this.isPinkAsking = false;
          this.ui.hideDialogue();
        }
      }

      const starDist = this.player.position.distanceTo(this.world.starBuddy.position);
      const starState = this.world.starBuddy.tagState;

      if (starState === 'chasing') {
        if (starDist < 2.15) {
          if (this.gameMode === 'guest' && this.network.isConnected) {
            this.isTouchingStar = true;
            this.player.setExpression('happy', 1.5);
            this.sound.playStarWin();
            this.ui.showDialogue('すごいね！まいまいのかち！', 4.5, 'star', false);
            this.network.send({ type: 'star_tag', action: 'catch' });
          } else {
            this._finishStarTag(true);
          }
        }
      } else if (starState !== 'preparing') {
        if (starDist < 2.1) {
          if (!this.isTouchingStar) {
            this.isTouchingStar = true;
            this.isStarAsking = true;
            this.isPinkAsking = false;
            this.isRainCloudAsking = false;
            this.world.starBuddy.startAsking();
            this.player.setExpression('happy', 1.2);
            this.sound.playStarGreet();
            this.sendSe('star');
            this.ui.showDialogue('やあ、まいまい！ボクと遊ぶ？', 0, 'star', true);
          }
        } else if (starDist > 4.2) {
          this.isTouchingStar = false;
          if (this.isStarAsking) {
            this.isStarAsking = false;
            this.world.starBuddy.cancelAsking();
            this.ui.hideDialogue();
          }
        }
      }

      const safeY = this.player.safeCloud
        ? this.player.safeCloud.position.y + this.player.safeLocalOffset.y
        : this.player.safeFallbackPos.y;

      if (!this.isRespawning && !this.player.isRidingPartner && this.player.position.y < Math.min(-18, safeY - 22)) {
        this._respawn();
      }
    }

    this._updateCamera(dt);
    let floorHidden = false;
    if (this.currentArea === 'castle') {
      floorHidden = this.castleInterior.updateFloorVisibility(this.camera.position, this.camLookTarget);
    } else if (this.currentArea === 'sun_moon') {
      this.sunMoonSpace.updateDoorVisibility(this.camera.position, this.camLookTarget, dt);
    }

    const shadowInfo = this._getCurrentShadowInfo(
      this.player.position.x,
      this.player.position.y,
      this.player.position.z
    );
    this.player.updateVisuals(dt, floorHidden ? null : shadowInfo);
    if (floorHidden && this.remotePlayer) {
      this.remotePlayer.dropShadow.visible = false;
    }

    if (this.currentArea === 'rain_land') {
      this.rainLand.syncReflections(this.player, this.remotePlayer, partnerHere);
    }

    if (this.currentArea === 'castle') {
      this.castleInterior.update(
        dt,
        this.player.position,
        partnerHere ? this.remotePlayer.position : null,
        this.player,
        this.remotePlayer,
        partnerHere
      );

      const gotCastleTSky = this.castleInterior.updateTransparentCoins(
        dt,
        this.player.position,
        this.player.radius,
        this.player.hasSunglassesEquipped,
        !this.isRespawning && !this.isAreaTransitioning
      );
      if (gotCastleTSky > 0) {
        this.addSky(gotCastleTSky);
        this.sound.playCoin();
        this.player.setExpression('happy', 0.45);
      }

      if (
        !this.isAreaTransitioning &&
        this.areaPortalCooldown <= 0 &&
        this.castleInterior.openAmount >= 0.55 &&
        Math.abs(this.player.position.x) < 1.42 &&
        this.player.position.z >= this.castleInterior.doorZ - 0.15
      ) {
        this._exitCastleInterior();
      } else if (
        !this.isAreaTransitioning &&
        this.areaPortalCooldown <= 0 &&
        this.castleInterior.isPlayerInUpperDoor(this.player.position)
      ) {
        this._enterSunMoonSpace();
      } else if (
        !this.isAreaTransitioning &&
        this.areaPortalCooldown <= 0 &&
        this.castleInterior.isPlayerInPortal(this.player.position)
      ) {
        this._enterMiniSkySlider();
      } else if (
        !this.isAreaTransitioning &&
        this.areaPortalCooldown <= 0 &&
        this.castleInterior.isPlayerInFlyPortal(this.player.position)
      ) {
        if (!this.ownedItems.angel_wings) {
          this.areaPortalCooldown = 1.6;
          this.sound.playClick();
          this.ui.showToast('「天使のはね」をショップでかうとあそべるよ！', 2.8);
        } else {
          this._enterMiniFlyContest();
        }
      } else if (
        !this.isAreaTransitioning &&
        this.areaPortalCooldown <= 0 &&
        this.castleInterior.isPlayerInPinballPortal(this.player.position)
      ) {
        if (!this.ownedItems.superball_gummy) {
          this.areaPortalCooldown = 1.6;
          this.sound.playClick();
          this.ui.showToast('「スーパーボールグミ」をショップでかうとあそべるよ！', 2.8);
        } else {
          this._enterMiniPinball();
        }
      } else if (
        !this.isAreaTransitioning &&
        this.areaPortalCooldown <= 0 &&
        this.castleInterior.isPlayerInHideSeekPortal(this.player.position)
      ) {
        if (!this.ownedItems.transparent_sunglasses) {
          this.areaPortalCooldown = 1.6;
          this.sound.playClick();
          this.ui.showToast('「とうめいサングラス」をショップでかうとあそべるよ！', 2.8);
        } else {
          this._enterMiniHideSeek();
        }
      } else if (
        !this.isAreaTransitioning &&
        this.areaPortalCooldown <= 0 &&
        this.castleInterior.isPlayerInGrandPrixPortal(this.player.position)
      ) {
        const hasBroom = !!this.ownedItems.magic_broom_cleared;
        const hasGiantWin = !!this.ownedItems.giant_race_won;

        if (!hasBroom || !hasGiantWin) {
          this.areaPortalCooldown = 1.6;
          this.sound.playClick();
          if (!hasBroom && !hasGiantWin) {
            this.ui.showToast('ほうきのれんしゅうクリアと デカまいまいレース1位で はいれるよ！', 3.2);
          } else if (!hasBroom) {
            this.ui.showToast('レインランドで まほうのほうきの れんしゅうを クリアすると はいれるよ！', 3.0);
          } else {
            this.ui.showToast('デカまいまいレースで 1位をとると はいれるよ！', 3.0);
          }
        } else {
          this._enterMiniMagicalGrandPrix();
        }
      }
    } else if (this.currentArea === 'sky' && !this.isAreaTransitioning && this.areaPortalCooldown <= 0) {
      const entranceArea = this.world.checkStructureEntrances(this.player.position);
      if (entranceArea === 'castle') {
        this._enterCastleInterior();
      } else if (entranceArea === 'giant_island') {
        this._enterGiantIsland();
      }
    }

    if (prevRiding !== this.player.isRidingPartner) {
      this.sendStatePacket();
    } else {
      this._syncNetwork(dt);
    }

    this.ui.updateChatBubbles();
  }

  _respawn() {
    this.isRespawning = true;
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      let targetPos;
      if (this.player.safeCloud && this.world.clouds.includes(this.player.safeCloud)) {
        targetPos = this.player.safeCloud.position.clone().add(this.player.safeLocalOffset);
      } else {
        targetPos = this.player.safeFallbackPos.clone();
      }

      this.player.resetTo(targetPos);
      this.ui.setRespawnFlash(false);
      this.isRespawning = false;
    }, 240);
  }

  _updateCamera(dt) {
    const targetOffsetY = this.isPlaying ? 0.9 : 1.05;
    this._tmpCamTarget.set(
      this.player.position.x,
      this.player.position.y + targetOffsetY,
      this.player.position.z
    );
    this.camLookTarget.lerp(this._tmpCamTarget, Math.min(1, dt * 10));

    const horizDist = Math.cos(this.camPitch) * this.camDist;
    const vertDist = Math.sin(this.camPitch) * this.camDist;

    const camX = this.camLookTarget.x + Math.sin(this.camYaw) * horizDist;
    const camY = this.camLookTarget.y + vertDist;
    const camZ = this.camLookTarget.z + Math.cos(this.camYaw) * horizDist;

    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(this.camLookTarget);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new MaimaiGame();
});
