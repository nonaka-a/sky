Object.assign(MaimaiGame.prototype, {
  _loadSkyCount() {
    try {
      const raw = window.localStorage ? window.localStorage.getItem('maimai_sky_currency') : null;
      if (raw !== null) {
        const parsed = parseInt(raw, 10);
        if (Number.isFinite(parsed) && parsed >= 0) return parsed;
      }
    } catch (e) {}
    return 0;
  },

  _saveSkyCount() {
    try {
      if (window.localStorage) {
        window.localStorage.setItem('maimai_sky_currency', String(this.skyCount));
      }
    } catch (e) {}
  },

  _loadOwnedItems() {
    try {
      const raw = window.localStorage ? window.localStorage.getItem('maimai_owned_items') : null;
      if (raw) {
        const obj = JSON.parse(raw);
        if (obj && typeof obj === 'object') return obj;
      }
    } catch (e) {}
    return {};
  },

  _saveOwnedItems() {
    try {
      if (window.localStorage) {
        window.localStorage.setItem('maimai_owned_items', JSON.stringify(this.ownedItems));
      }
    } catch (e) {}
  },

  _loadNightMode() {
    try {
      return !!(window.localStorage && window.localStorage.getItem('maimai_world_night') === '1');
    } catch (e) {}
    return false;
  },

  _saveNightMode() {
    try {
      if (window.localStorage) {
        window.localStorage.setItem('maimai_world_night', this.isNightWorld ? '1' : '0');
      }
    } catch (e) {}
  },

  setNightWorld(isNight, broadcast = false) {
    this.isNightWorld = !!isNight;
    this._saveNightMode();
    if (this.world) {
      this.world.setNightMode(this.isNightWorld);
    }
    if (this.giantIsland) {
      this.giantIsland.setNightMode(this.isNightWorld);
    }
    if (this.miniGiantRace) {
      this.miniGiantRace.setNightMode(this.isNightWorld);
    }
    if (this.sunMoonSpace && !this.sunMoonSpace.swapEvent.active) {
      this.sunMoonSpace.syncNightState(this.isNightWorld);
    }
    if (broadcast && this.network && this.network.isConnected) {
      this.network.send({ type: 'night_mode', nw: this.isNightWorld ? 1 : 0 });
    }
  },

  addSky(amount) {
    if (!amount || amount <= 0) return;
    this.skyCount += amount;
    this._saveSkyCount();
    this.ui.updateSkyCount(this.skyCount, true);
  },

  resetSkyAndItems() {
    this.skyCount = 0;
    this._saveSkyCount();
    this.ownedItems = {};
    this._saveOwnedItems();
    this.wingsDesired = false;
    this.sunglassesDesired = false;
    this.isTouchingTransparent = false;
    this.isPinkAsking = false;
    this.pinkDialogueIndex = 0;
    if (this.world && this.world.gardenIsland) {
      this.world.gardenIsland.setBeanstalkGrown(false);
    }
    if (this.player) {
      this.player.clearJumpCharge();
    }
    this._syncWingsButtonAndEquip();
    this.ui.updateSkyCount(this.skyCount, false);
    this.ui.refreshShopUI();
    this.sendStatePacket();
  },

  _syncWingsButtonAndEquip() {
    const inSlider = this.currentArea === 'mini_skySlider';
    const inFly = this.currentArea === 'mini_flyContest';
    const inPinball = this.currentArea === 'mini_pinball';
    const inRace = this.currentArea === 'mini_giantRace';
    const inHideSeek = this.currentArea === 'mini_hideSeek';
    const inBroom = this.currentArea === 'mini_magicBroom';
    const inGrandPrix = this.currentArea === 'mini_magicalGrandPrix';

    const canUseWings = !!this.ownedItems.angel_wings && !inSlider && !inFly && !inPinball && !inBroom && !inGrandPrix;
    const equipped = inFly ? !!this.ownedItems.angel_wings : (canUseWings && this.wingsDesired);

    const canUseSunglasses =
      !!this.ownedItems.transparent_sunglasses &&
      !inSlider &&
      !inFly &&
      !inPinball &&
      !inRace &&
      !inHideSeek &&
      !inBroom &&
      !inGrandPrix;
    const sunglassesEquipped = inHideSeek
      ? !!(this.miniHideSeek && this.miniHideSeek.runState === 'playing' && this.miniHideSeek.sunglassesOn)
      : (canUseSunglasses && this.sunglassesDesired);

    if (this.player) {
      this.player.setWingsEquipped(equipped);
      this.player.setSunglassesEquipped(sunglassesEquipped);
    }
    if (this.ui) {
      this.ui.updateWingsButton(canUseWings, equipped);
      this.ui.updateSunglassesButton(canUseSunglasses, sunglassesEquipped, canUseWings);
      this.ui.setSunglassesOverlay(sunglassesEquipped);
    }
  },

  toggleWingsEquipped() {
    if (!this.ownedItems.angel_wings || this.currentArea === 'mini_skySlider' || this.currentArea === 'mini_flyContest' || this.currentArea === 'mini_pinball' || this.currentArea === 'mini_magicBroom' || this.currentArea === 'mini_magicalGrandPrix') return;
    this.wingsDesired = !this.wingsDesired;
    this._syncWingsButtonAndEquip();
    if (this.wingsDesired) {
      this.sound.playWingFlap();
      this.sendSe('wing');
    } else {
      this.sound.playClick();
    }
    this.sendStatePacket();
  },

  toggleSunglassesEquipped() {
    if (
      !this.ownedItems.transparent_sunglasses ||
      this.currentArea === 'mini_skySlider' ||
      this.currentArea === 'mini_flyContest' ||
      this.currentArea === 'mini_pinball' ||
      this.currentArea === 'mini_giantRace' ||
      this.currentArea === 'mini_hideSeek' ||
      this.currentArea === 'mini_magicBroom' ||
      this.currentArea === 'mini_magicalGrandPrix'
    ) return;
    this.sunglassesDesired = !this.sunglassesDesired;
    this._syncWingsButtonAndEquip();
    this.sound.playSunglassesToggle(this.sunglassesDesired);
    if (!this.sunglassesDesired) {
      this.isTouchingTransparent = false;
    }
  },

  openShopFromDialogue() {
    this.isShopAsking = false;
    this.ui.showDialogue('いらっしゃい、買いたいものはある？', 0, 'angel', false);
    this.ui.openShopModal();
  },

  buyAngelWings() {
    if (this.ownedItems.angel_wings) return;
    const price = 100;
    if (this.skyCount < price) {
      this.sound.playClick();
      this.ui.showToast('スカイがたりないよ！', 2.2);
      return;
    }

    this.skyCount -= price;
    this._saveSkyCount();
    this.ownedItems.angel_wings = true;
    this._saveOwnedItems();

    this.ui.updateSkyCount(this.skyCount, true);
    this.ui.refreshShopUI();
    this._syncWingsButtonAndEquip();
    this.sound.playBuy();
    this.ui.showToast('「天使のはね」をかったよ！', 3.0);
  },

  buySuperballGummy() {
    if (this.ownedItems.superball_gummy) return;
    const price = 150;
    if (this.skyCount < price) {
      this.sound.playClick();
      this.ui.showToast('スカイがたりないよ！', 2.2);
      return;
    }

    this.skyCount -= price;
    this._saveSkyCount();
    this.ownedItems.superball_gummy = true;
    this._saveOwnedItems();

    this.ui.updateSkyCount(this.skyCount, true);
    this.ui.refreshShopUI();
    this.sound.playBuy();
    this.ui.showToast('「スーパーボールグミ」をかったよ！', 3.0);
  },

  buyMagicSeed() {
    if (this.ownedItems.magic_seed) return;
    const price = 200;
    if (this.skyCount < price) {
      this.sound.playClick();
      this.ui.showToast('スカイがたりないよ！', 2.2);
      return;
    }

    this.skyCount -= price;
    this._saveSkyCount();
    this.ownedItems.magic_seed = true;
    this._saveOwnedItems();

    this.ui.updateSkyCount(this.skyCount, true);
    this.ui.refreshShopUI();
    this.sound.playBuy();
    this.ui.showToast('「まほうのタネ」をかったよ！', 3.0);
  },

  buyTransparentSunglasses() {
    if (this.ownedItems.transparent_sunglasses) return;
    const price = 250;
    if (this.skyCount < price) {
      this.sound.playClick();
      this.ui.showToast('スカイがたりないよ！', 2.2);
      return;
    }

    this.skyCount -= price;
    this._saveSkyCount();
    this.ownedItems.transparent_sunglasses = true;
    this._saveOwnedItems();

    this.ui.updateSkyCount(this.skyCount, true);
    this.ui.refreshShopUI();
    this._syncWingsButtonAndEquip();
    this.sound.playBuy();
    this.ui.showToast('「とうめいサングラス」をかったよ！', 3.0);
  },

  _getGiantRaceResultLines(rank) {
    if (rank === 1) {
      return [
        'なんとぉ…！1位になっちゃうとはね！すごいな、キミ！',
        'そんなキミには1位のプレゼント、20スカイをどうぞぉ！'
      ];
    }
    if (rank === 2) {
      return [
        '2位なんて、なかなかやるねぇキミ！',
        'でも、ボクに勝つのはむずかしいぞぉ、ふっふっふ'
      ];
    }
    if (rank >= 3 && rank <= 5) {
      return ['ボクたちのスピードになれてきたかなぁ？また、きょうそうしよぉ'];
    }
    return ['いつでもちょうせんしてねぇ'];
  },

  _startGiantRaceResultDialogue(rank, playerPos) {
    const lines = this._getGiantRaceResultLines(rank);
    this.giantRaceResultTalk = {
      active: true,
      rank,
      lines,
      index: 0
    };

    const redGiant = this.giantIsland && this.giantIsland.giantMaimais && this.giantIsland.giantMaimais[0];
    if (redGiant) {
      redGiant.exprTimer = 0;
      redGiant.setTalking(true, playerPos);
      redGiant.setExpression(rank <= 2 ? 'happy' : 'normal');
    }

    this.sound.playHeartGreet();
    this.ui.showDialogue(lines[0], 0, 'giant_red', false, 'うん', 'またこんど', true);
  },

  _endGiantRaceResultDialogue(resetTalkCooldown = false) {
    const wasActive = this.giantRaceResultTalk.active;
    this.giantRaceResultTalk = {
      active: false,
      rank: 0,
      lines: [],
      index: 0
    };

    if (wasActive) {
      this.ui.hideDialogue();
      if (resetTalkCooldown) {
        this.giantRedTalkCooldown = 2.5;
      }
    }

    const redGiant = this.giantIsland && this.giantIsland.giantMaimais && this.giantIsland.giantMaimais[0];
    if (redGiant) {
      redGiant.setTalking(false);
      redGiant.exprTimer = 0;
      redGiant.setExpression('normal');
    }
  },

  onDialogueTap() {
    if (!this.isPlaying || this.isPaused) return;
    if (this.isSunMoonAsking && this.sunMoonTalkPhase === 1) {
      this.sound.playClick();
      this.sunMoonTalkPhase = 2;
      const isMoonNow = this.sunMoonSpace ? this.sunMoonSpace.isNight : this.isNightWorld;
      if (isMoonNow) {
        this.ui.showDialogue(
          'わたしは会ったことないんだけど、\n昼を作る「たいよう」もいるんだよ。\nかれにかわる？',
          0,
          'moon',
          true,
          'うん',
          'またこんど',
          false
        );
      } else {
        this.ui.showDialogue(
          'わたしは会ったことないんだが、\n夜を作る「月」もいるんだよ。\nかのじょにかわろうか？',
          0,
          'sun',
          true,
          'うん',
          'またこんど',
          false
        );
      }
      return;
    }
    if (this.isWhiteBroomTransitionReady) {
      this.isWhiteBroomTransitionReady = false;
      this.sound.playClick();
      this.ui.hideDialogue();
      this._enterMiniMagicBroom();
      return;
    }
    if (this.currentArea === 'mini_magicBroom' && this.miniMagicBroom && this.miniMagicBroom.runState === 'intro') {
      this.sound.playClick();
      this.ui.hideDialogue();
      this.miniMagicBroom.dismissIntro();
      return;
    }
    if (this.whiteBroomClearTalk) {
      this.whiteBroomClearTalk = false;
      this.sound.playClick();
      if (this.rainLand && this.rainLand.whiteBuddy) {
        this.rainLand.whiteBuddy.setTalking(false);
        this.rainLand.whiteBuddy.setExpression('normal');
      }
      this.ui.hideDialogue();
      return;
    }
    if (this.whiteTalk && this.whiteTalk.active) {
      this.sound.playClick();
      const nextIndex = this.whiteTalk.index + 1;
      if (nextIndex < this.whiteTalk.lines.length) {
        this.whiteTalk.index = nextIndex;
        this.ui.showDialogue(
          this.whiteTalk.lines[nextIndex],
          0,
          'white',
          false,
          'うん',
          'またこんど',
          true
        );
      } else {
        this.whiteTalk.active = false;
        this.whiteTalk.index = 0;
        if (this.rainLand && this.rainLand.whiteBuddy) {
          this.rainLand.whiteBuddy.setTalking(false);
          this.rainLand.whiteBuddy.setExpression('normal');
        }
        this.ui.hideDialogue();
      }
      return;
    }
    if (this.rainStarTalk && this.rainStarTalk.active) {
      this.sound.playClick();
      const nextIndex = this.rainStarTalk.index + 1;
      if (nextIndex < this.rainStarTalk.lines.length) {
        this.rainStarTalk.index = nextIndex;
        this.ui.showDialogue(
          this.rainStarTalk.lines[nextIndex],
          0,
          'star',
          false,
          'うん',
          'またこんど',
          true
        );
      } else {
        this.rainStarTalk.active = false;
        this.rainStarTalk.index = 0;
        if (this.rainLand) {
          this.rainLand.starTalking = false;
          if (this.rainLand.starBuddy) {
            this.rainLand.starBuddy.setExpression('normal');
          }
        }
        this.ui.hideDialogue();
      }
      return;
    }
    if (this.rainHeartTalk && this.rainHeartTalk.active) {
      this.sound.playClick();
      const nextIndex = this.rainHeartTalk.index + 1;
      if (nextIndex < this.rainHeartTalk.lines.length) {
        this.rainHeartTalk.index = nextIndex;
        this.ui.showDialogue(
          this.rainHeartTalk.lines[nextIndex],
          0,
          'heart',
          false,
          'うん',
          'またこんど',
          true
        );
      } else {
        this.rainHeartTalk.active = false;
        this.rainHeartTalk.index = 0;
        if (this.rainLand) {
          this.rainLand.heartTalking = false;
          if (this.rainLand.heartBuddy) {
            this.rainLand.heartBuddy.setExpression('normal');
          }
        }
        this.ui.hideDialogue();
      }
      return;
    }
    if (this.giantRaceResultTalk.active) {
      this.sound.playClick();
      const nextIndex = this.giantRaceResultTalk.index + 1;
      if (nextIndex < this.giantRaceResultTalk.lines.length) {
        this.giantRaceResultTalk.index = nextIndex;
        this.ui.showDialogue(
          this.giantRaceResultTalk.lines[nextIndex],
          0,
          'giant_red',
          false,
          'うん',
          'またこんど',
          true
        );
      } else {
        const finishedRank = this.giantRaceResultTalk.rank;
        this._endGiantRaceResultDialogue(true);
        if (finishedRank === 1) {
          this.addSky(20);
          this.sound.playCoin();
          this.ui.showToast('20スカイをもらったよ！', 2.8);
          this.player.setExpression('happy', 2.0);
        }
      }
      return;
    }
    if (this.isGiantRedAsking && this.giantRedTalkPhase === 1) {
      this.sound.playClick();
      this.giantRedTalkPhase = 2;
      this.ui.showDialogue(
        'ボクたちデカまいまいと、きょうそうしない？キミが勝ったらいいものあげるよぉ',
        0,
        'giant_red',
        true,
        'うん',
        'またこんど',
        false
      );
    }
  },

  acceptSunMoonSwap() {
    if (!this.isSunMoonAsking || !this.sunMoonSpace) return;
    this.isSunMoonAsking = false;
    this.sunMoonTalkPhase = 0;
    this.ui.hideDialogue();

    const toNight = !this.sunMoonSpace.isNight;
    this.controls.reset();
    this.player.clearJumpCharge();
    this.player.isRidingPartner = false;
    this.player.velocity.set(0, 0, 0);
    this.ui.setSunglassesOverlay(false);
    this.ui.setCutsceneMode(true);

    this.sunMoonSpace.startSwapCutscene(toNight, (newIsNight) => {
      this.setNightWorld(newIsNight, true);
      if (this.isPlaying) {
        this.ui.setCutsceneMode(false);
        this._syncWingsButtonAndEquip();
      }
      this.sunMoonTalkCooldown = 1.8;
    });
  },

  declineSunMoonSwap() {
    this.isSunMoonAsking = false;
    this.sunMoonTalkPhase = 0;
    this.sunMoonTalkCooldown = 1.5;
    this.ui.hideDialogue();
  },

  acceptGiantRace() {
    if (!this.isGiantRedAsking) return;
    this.isGiantRedAsking = false;
    this.giantRedTalkPhase = 0;
    this.isTouchingGiantRed = false;
    if (this.giantIsland && this.giantIsland.giantMaimais && this.giantIsland.giantMaimais[0]) {
      this.giantIsland.giantMaimais[0].setTalking(false);
    }
    this.ui.hideDialogue();
    this._enterMiniGiantRace();
  },

  declineGiantRace() {
    this.isGiantRedAsking = false;
    this.giantRedTalkPhase = 0;
    this.giantRedTalkCooldown = 2.0;
    if (this.giantIsland && this.giantIsland.giantMaimais && this.giantIsland.giantMaimais[0]) {
      this.giantIsland.giantMaimais[0].setTalking(false);
    }
    this.ui.hideDialogue();
  },

  acceptRainLand() {
    if (!this.isRainCloudAsking) return;
    this.isRainCloudAsking = false;
    this.ui.hideDialogue();
    this._enterRainLand();
  },

  declineRainLand() {
    this.isRainCloudAsking = false;
    this.ui.hideDialogue();
  },

  acceptRainLandExit() {
    if (!this.isRainExitAsking) return;
    this.isRainExitAsking = false;
    this.ui.hideDialogue();
    this._exitRainLandToWorld();
  },

  declineRainLandExit() {
    this.isRainExitAsking = false;
    this.ui.hideDialogue();
  },

  acceptWhiteBroom() {
    if (!this.isWhiteMagicAsking) return;
    this.isWhiteMagicAsking = false;
    this.isWhiteBroomTransitionReady = true;
    if (this.rainLand && this.rainLand.whiteBuddy) {
      this.rainLand.whiteBuddy.setTalking(true);
      this.rainLand.whiteBuddy.setExpression('happy', 5.0);
    }
    this.ui.showDialogue(
      'じゃあ、ちょっとれんしゅうしてみようかのぉ',
      0,
      'white',
      false,
      'うん',
      'またこんど',
      true
    );
  },

  declineWhiteBroom() {
    this.isWhiteMagicAsking = false;
    this.isWhiteBroomTransitionReady = false;
    if (this.rainLand && this.rainLand.whiteBuddy) {
      this.rainLand.whiteBuddy.setTalking(false);
      this.rainLand.whiteBuddy.setExpression('normal');
    }
    this.ui.hideDialogue();
  },

  startBeanstalkCutscene() {
    if (this.beanstalkCutscene.active || this.currentArea !== 'sky') return;
    const garden = this.world.gardenIsland;
    if (!garden) return;

    this.isPinkAsking = false;
    this.isStarAsking = false;
    this.isShopAsking = false;
    this.controls.reset();
    this.player.clearJumpCharge();
    this.player.isRidingPartner = false;
    this.player.velocity.set(0, 0, 0);
    this.ui.setSunglassesOverlay(false);
    this.ui.setCutsceneMode(true);

    this.beanstalkCutscene = {
      active: true,
      phase: 'wait',
      phaseTimer: 0,
      timer: 0,
      seedThrown: false,
      seedLanded: false,
      rumbleStarted: false,
      surprised: false
    };
  },

  _beginBeanstalkCutscenePlay() {
    const garden = this.world.gardenIsland;
    if (!garden) return;

    const soil = garden.soilCenterWorld;
    const groundY = garden.groundWorldY;

    this.player.position.set(soil.x - 2.9, groundY + this.player.radius, soil.z);
    this.player.velocity.set(0, 0, 0);
    this.player.isGrounded = true;
    this.player.facingYaw = Math.PI / 2;
    this.player.setExpression('normal');

    const pinkStart = new THREE.Vector3(
      soil.x + 2.9,
      groundY + this.world.pinkBuddy.radius,
      soil.z
    );
    this.world.pinkBuddy.setCutscenePose(pinkStart, -Math.PI / 2, 0, 0, 1.0);
    this.world.pinkBuddy.setExpression('normal');

    garden.hideThrowSeed();
    garden.setBeanstalkGrowthProgress(0);

    this.camera.position.set(soil.x, groundY + 4.9, soil.z + 11.2);
    this.camLookTarget.set(soil.x, groundY + 0.65, soil.z);
    this.camera.lookAt(this.camLookTarget);
  },

  _endBeanstalkCutscene(aborted = false) {
    const garden = this.world.gardenIsland;
    if (garden) {
      garden.hideThrowSeed();
      if (!aborted) {
        garden.setBeanstalkGrown(true);
        this.ownedItems.beanstalk_grown = true;
        this._saveOwnedItems();
      } else {
        garden.setBeanstalkGrown(!!this.ownedItems.beanstalk_grown);
      }
    }

    if (this.world && this.world.pinkBuddy) {
      this.world.pinkBuddy.clearCutscenePose();
      this.world.pinkBuddy.setExpression('normal');
    }

    if (!aborted && garden) {
      const soil = garden.soilCenterWorld;
      const groundY = garden.groundWorldY;
      this.player.position.set(soil.x - 2.8, groundY + this.player.radius, soil.z - 4.2);
      this.player.velocity.set(0, 0, 0);
      this.player.isGrounded = true;
      this.player.facingYaw = Math.atan2(2.8, 4.2);
      this.player.setExpression('happy', 1.2);
      this.camYaw = 0;
      this.camPitch = 0.36;
      this.camLookTarget.set(this.player.position.x, this.player.position.y + 0.9, this.player.position.z);
      this._updateCamera(1.0);
      this.isTouchingPink = false;
      this.pinkDialogueIndex = 0;

      if (this.isPlaying && this.sound.enabled) {
        this.sound.startBgm();
      }
    }

    this.ui.setRespawnFlash(false);
    this.beanstalkCutscene.active = false;
    if (this.isPlaying) {
      this.ui.setCutsceneMode(false);
      this._syncWingsButtonAndEquip();
    }
  },

  _updateBeanstalkCutscene(dt) {
    const cs = this.beanstalkCutscene;
    const garden = this.world.gardenIsland;
    if (!garden) {
      this._endBeanstalkCutscene(true);
      return;
    }

    const soil = garden.soilCenterWorld;
    const groundY = garden.groundWorldY;
    const partnerHere = !!(this.remotePlayer && this.remoteArea === this.currentArea);

    this.world.updateChunks(
      this.player.position,
      dt,
      this.gameMode === 'guest' && this.network.isConnected,
      this.remoteHeartState,
      this.remoteStarState,
      partnerHere ? this.remotePlayer.position : null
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

    if (cs.phase === 'wait' || cs.phase === 'fade') {
      cs.phaseTimer += dt;

      const waitShadow = this._getCurrentShadowInfo(
        this.player.position.x,
        this.player.position.y,
        this.player.position.z
      );
      this.player.updateVisuals(dt, waitShadow);
      this._updateCamera(dt);
      this._syncNetwork(dt);

      if (cs.phase === 'wait' && cs.phaseTimer >= 1.0) {
        cs.phase = 'fade';
        cs.phaseTimer = 0;
        this.sound.stopBgm();
        this.ui.setRespawnFlash(true);
      } else if (cs.phase === 'fade' && cs.phaseTimer >= 0.32) {
        this._beginBeanstalkCutscenePlay();
        this.ui.setRespawnFlash(false);
        cs.phase = 'play';
        cs.timer = 0;
      }
      return;
    }

    cs.timer += dt;
    const t = cs.timer;

    if (!cs.seedThrown && t >= 0.8) {
      cs.seedThrown = true;
      this.player.triggerSquash(1.32);
      this.player.setExpression('jump', 0.45);
      this.sound.playSeedThrow();
    }

    if (t >= 0.8 && t <= 1.65) {
      const seedT = THREE.MathUtils.clamp((t - 0.8) / 0.85, 0, 1);
      const throwOrigin = new THREE.Vector3(
        soil.x - 2.35,
        groundY + this.player.radius + 0.2,
        soil.z
      );
      garden.updateThrowSeed(seedT, throwOrigin);
    } else if (!cs.seedLanded && t > 1.65) {
      cs.seedLanded = true;
      garden.hideThrowSeed();
      this.sound.playLand(0.95);
    }

    if (!cs.rumbleStarted && t >= 4.65) {
      cs.rumbleStarted = true;
      this.sound.playBeanstalkRumble();
      this.sound.playSurprise();
      this.player.setExpression('fall', 9.8);
      this.world.pinkBuddy.setExpression('surprised', 9.8);
    }

    let growT = 0;
    if (t >= 5.1) {
      growT = THREE.MathUtils.clamp((t - 5.1) / 4.3, 0, 1);
      garden.setBeanstalkGrowthProgress(growT);
    }

    if (!cs.surprised && t >= 5.3) {
      cs.surprised = true;
      this.sound.playSurprise();
    }

    const isTopViewCut = t >= 9.5;
    let playerX = soil.x - 2.9;
    let playerZ = soil.z;
    let playerYaw = Math.PI / 2;
    let playerHopY = 0;
    let playerPitch = 0;

    let pinkX = soil.x + 2.9;
    let pinkZ = soil.z;
    let pinkYaw = -Math.PI / 2;
    let pinkHopY = 0;
    let pinkPitch = 0;
    let pinkSquash = 1.0;

    if (t >= 4.65 && t < 9.5) {
      const pt = t - 4.65;
      playerHopY = Math.abs(Math.sin(pt * 17.5)) * 0.56;
      pinkHopY = Math.abs(Math.cos(pt * 16.5)) * 0.56;
      playerX += Math.sin(pt * 25.0) * 0.22;
      playerZ += Math.cos(pt * 21.0) * 0.14;
      pinkX -= Math.sin(pt * 24.0) * 0.22;
      pinkZ += Math.sin(pt * 20.0) * 0.14;

      playerYaw = Math.PI / 2 + Math.sin(pt * 19.0) * 0.65;
      pinkYaw = -Math.PI / 2 - Math.sin(pt * 18.0 + 0.7) * 0.65;
      pinkSquash = 1.0 + Math.sin(pt * 26.0) * 0.22;

      if (t >= 5.3) {
        playerPitch = 0.65;
        pinkPitch = 0.65;
      }
    } else if (isTopViewCut) {
      const pt = t - 9.5;
      const shakeDecay = THREE.MathUtils.clamp(1.0 - pt / 2.2, 0.15, 1.0);
      playerX = soil.x - 2.8 + Math.sin(pt * 28.0) * 0.06 * shakeDecay;
      playerZ = soil.z - 4.2;
      pinkX = soil.x + 2.8 - Math.sin(pt * 27.0) * 0.06 * shakeDecay;
      pinkZ = soil.z - 4.2;

      playerHopY = Math.abs(Math.sin(pt * 14.0)) * 0.14 * shakeDecay;
      pinkHopY = Math.abs(Math.cos(pt * 14.0)) * 0.14 * shakeDecay;
      pinkSquash = 1.0 + Math.sin(pt * 20.0) * 0.08 * shakeDecay;

      playerYaw = Math.atan2(2.8, 4.2);
      pinkYaw = Math.atan2(-2.8, 4.2);
      playerPitch = 1.15;
      pinkPitch = 1.15;
    }

    this.player.position.set(playerX, groundY + this.player.radius + playerHopY, playerZ);
    this.player.facingYaw = playerYaw;

    const pinkPos = new THREE.Vector3(
      pinkX,
      groundY + this.world.pinkBuddy.radius,
      pinkZ
    );
    this.world.pinkBuddy.setCutscenePose(pinkPos, pinkYaw, pinkPitch, pinkHopY, pinkSquash);
    this.world.pinkBuddy.update(this.world.time, dt, this.player.position);

    const shadowInfo = this._getCurrentShadowInfo(
      this.player.position.x,
      this.player.position.y,
      this.player.position.z
    );
    this.player.updateVisuals(dt, shadowInfo);

    this._tmpCutsceneQuat1.setFromAxisAngle(this._tmpAxisY, playerYaw);
    this._tmpCutsceneQuat2.setFromAxisAngle(this._tmpAxisX, -playerPitch);
    this._tmpCutsceneQuat1.multiply(this._tmpCutsceneQuat2);
    this.player.rollQuat.copy(this._tmpCutsceneQuat1);
    this.player.rollHolder.quaternion.copy(this._tmpCutsceneQuat1);

    let shakeAmp = 0;
    if (t >= 4.65 && t < 10.6) {
      const rampIn = THREE.MathUtils.clamp((t - 4.65) / 0.45, 0, 1);
      const rampOut = THREE.MathUtils.clamp((10.6 - t) / 1.1, 0, 1);
      shakeAmp = 0.26 * Math.min(rampIn, rampOut);
    }
    const shakeX = shakeAmp > 0 ? Math.sin(t * 45.0) * shakeAmp : 0;
    const shakeY = shakeAmp > 0 ? Math.cos(t * 59.0) * shakeAmp * 0.8 : 0;

    if (t < 5.3) {
      const zoomP = THREE.MathUtils.smoothstep(THREE.MathUtils.clamp(t / 5.3, 0, 1), 0, 1);
      this.camera.position.set(
        soil.x + shakeX,
        groundY + THREE.MathUtils.lerp(4.9, 3.1, zoomP) + shakeY,
        soil.z + THREE.MathUtils.lerp(11.2, 7.2, zoomP)
      );
      this.camLookTarget.set(
        soil.x + shakeX * 0.5,
        groundY + THREE.MathUtils.lerp(0.65, 0.78, zoomP) + shakeY * 0.5,
        soil.z
      );
    } else if (t < 9.5) {
      const upP = THREE.MathUtils.clamp((t - 5.3) / 4.2, 0, 1);
      this.camera.position.set(
        soil.x + shakeX,
        groundY + 0.75 + shakeY,
        soil.z + 9.2
      );
      this.camLookTarget.set(
        soil.x + shakeX * 0.5,
        groundY + THREE.MathUtils.lerp(3.2, 24.5, upP) + shakeY * 0.5,
        soil.z
      );
    } else {
      const pullP = THREE.MathUtils.smoothstep(THREE.MathUtils.clamp((t - 9.5) / 4.2, 0, 1), 0, 1);
      this.camera.position.set(
        soil.x + shakeX * 0.6,
        groundY + THREE.MathUtils.lerp(11.2, 26.5, pullP) + shakeY * 0.6,
        soil.z - 2.2
      );
      this.camLookTarget.set(
        soil.x + shakeX * 0.3,
        groundY + 1.0,
        soil.z - 3.4
      );
    }
    this.camera.lookAt(this.camLookTarget);

    this._syncNetwork(dt);

    if (t >= 13.8) {
      this._endBeanstalkCutscene(false);
    }
  }
});