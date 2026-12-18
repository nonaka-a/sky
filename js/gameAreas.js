Object.assign(MaimaiGame.prototype, {
  _enterCastleInterior() {
    if (this.isAreaTransitioning || this.currentArea === 'castle') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this._ensureCastleInterior();
      this.currentArea = 'castle';
      this.sound.setBgmMode('default');
      this.ui.hideSliderTimer();
      this.player.setScene(this.castleInterior.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.castleInterior.scene);
      }

      this._syncWingsButtonAndEquip();
      this.castleInterior.resetDoor();
      const spawnPos = new THREE.Vector3(0, this.player.radius, 11.4);
      this.player.facingYaw = Math.PI;
      this.player.resetTo(spawnPos);
      this.camYaw = Math.PI;
      this.camPitch = 0.24;
      this.camLookTarget.set(spawnPos.x, spawnPos.y + 0.9, spawnPos.z);
      this._updateCamera(1.0);
      this.castleInterior.updateFloorVisibility(this.camera.position, this.camLookTarget);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 220);
  },

  _exitCastleInterior() {
    if (this.isAreaTransitioning || this.currentArea === 'sky') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this.currentArea = 'sky';
      this.ui.hideSliderTimer();
      this.player.setScene(this.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.scene);
      }

      const castlePos = this.world.castleIsland
        ? this.world.castleIsland.position
        : new THREE.Vector3(0, 3.5, -74);
      const groundY = this.world.castleIsland
        ? this.world.castleIsland.groundWorldY
        : 4.7;

      const exitPos = new THREE.Vector3(
        castlePos.x,
        groundY + this.player.radius,
        castlePos.z + 2.6
      );

      this.world.updateChunks(
        exitPos,
        0.016,
        this.gameMode === 'guest' && this.network.isConnected,
        this.remoteHeartState,
        this.remoteStarState,
        this.remotePlayer && this.remoteArea === 'sky' ? this.remotePlayer.position : null
      );

      this._syncWingsButtonAndEquip();
      this.player.facingYaw = 0;
      this.player.resetTo(exitPos);
      this.player.safeCloud = null;
      this.player.safeFallbackPos.copy(exitPos);
      this.camYaw = 0;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch, -0.78, 1.15);
      this.camLookTarget.set(exitPos.x, exitPos.y + 0.9, exitPos.z);
      this._updateCamera(1.0);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 220);
  },

  _enterSunMoonSpace() {
    if (this.isAreaTransitioning || this.currentArea === 'sun_moon') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.isTouchingSunMoon = false;
    this.isSunMoonAsking = false;
    this.sunMoonTalkPhase = 0;
    this.sunMoonTalkCooldown = 0;
    this.ui.hideDialogue();
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this._ensureSunMoonSpace();
      this.sunMoonSpace.syncNightState(this.isNightWorld);
      this.sunMoonSpace.resetDoor();
      this.currentArea = 'sun_moon';
      this.sound.setBgmMode('default');
      this.ui.hideSliderTimer();
      this.player.setScene(this.sunMoonSpace.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.sunMoonSpace.scene);
      }

      this._syncWingsButtonAndEquip();
      const spawnPos = this.sunMoonSpace.getSpawnPosition(this.player.radius);
      this.player.facingYaw = Math.PI;
      this.player.resetTo(spawnPos);
      this.camYaw = 0;
      this.camPitch = 0.22;
      this.camLookTarget.set(spawnPos.x, spawnPos.y + 0.9, spawnPos.z);
      this._updateCamera(1.0);
      this.sunMoonSpace.updateDoorVisibility(this.camera.position, this.camLookTarget, 1.0);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 220);
  },

  _exitSunMoonSpaceToCastle() {
    if (this.isAreaTransitioning || this.currentArea !== 'sun_moon') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.isTouchingSunMoon = false;
    this.isSunMoonAsking = false;
    this.sunMoonTalkPhase = 0;
    this.ui.hideDialogue();
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this._ensureCastleInterior();
      this.currentArea = 'castle';
      this.sound.setBgmMode('default');
      this.ui.hideSliderTimer();
      this.player.setScene(this.castleInterior.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.castleInterior.scene);
      }

      this._syncWingsButtonAndEquip();
      this.castleInterior.resetDoor();
      const upperSpawn = this.castleInterior.getUpperDoorSpawnInfo(this.player.radius);
      this.player.facingYaw = upperSpawn.facingYaw;
      this.player.resetTo(upperSpawn.position);
      this.camYaw = upperSpawn.facingYaw + Math.PI;
      this.camPitch = 0.24;
      this.camLookTarget.set(upperSpawn.position.x, upperSpawn.position.y + 0.9, upperSpawn.position.z);
      this._updateCamera(1.0);
      this.castleInterior.updateFloorVisibility(this.camera.position, this.camLookTarget);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 220);
  },

  _enterGiantIsland() {
    if (this.isAreaTransitioning || this.currentArea === 'giant_island') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.isTouchingGiantRed = false;
    this.isGiantRedAsking = false;
    this.giantRedTalkPhase = 0;
    this.giantRedTalkCooldown = 0;
    this._endGiantRaceResultDialogue(false);
    this.giantIntro.active = false;
    this.isPinkAsking = false;
    this.isStarAsking = false;
    this.isShopAsking = false;
    this.ui.hideDialogue();
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this._ensureGiantIsland();
      this.giantIsland.setNightMode(this.isNightWorld);
      this.currentArea = 'giant_island';
      this.sound.setBgmMode('giant_island');
      this.ui.hideSliderTimer();
      this.player.setScene(this.giantIsland.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.giantIsland.scene);
      }

      this._syncWingsButtonAndEquip();
      const intro = this.giantIsland.getIntroJumpInfo(this.player.radius);
      const dy = intro.landPos.y - intro.startPos.y;
      const vy0 = (dy + 0.5 * intro.gravity * intro.duration * intro.duration) / intro.duration;

      this.giantIntro = {
        active: true,
        timer: 0,
        duration: intro.duration,
        gravity: intro.gravity,
        vy0,
        startPos: intro.startPos.clone(),
        landPos: intro.landPos.clone()
      };

      const vx = (intro.landPos.x - intro.startPos.x) / intro.duration;
      const vz = (intro.landPos.z - intro.startPos.z) / intro.duration;
      this.player.facingYaw = Math.atan2(vx, vz);
      this.player.resetTo(intro.startPos);
      this.player.velocity.set(vx, vy0, vz);
      this.player.isGrounded = false;
      this.player.triggerSquash(1.38);
      this.player.setExpression('jump', 0.8);
      if (this.player.hasWingsEquipped) {
        this.player.triggerWingFlap();
      }
      this.sound.playJump();
      this.sendSe('jump');

      this.camYaw = Math.atan2(intro.landPos.x, intro.landPos.z);
      this.camPitch = -0.12;
      this.camLookTarget.set(intro.startPos.x, intro.startPos.y + 0.9, intro.startPos.z);
      this._updateCamera(1.0);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 240);
  },

  _exitGiantIslandToWorld() {
    if (this.isAreaTransitioning || this.currentArea !== 'giant_island') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.4;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.isTouchingGiantRed = false;
    this.isGiantRedAsking = false;
    this.giantRedTalkPhase = 0;
    this._endGiantRaceResultDialogue(false);
    if (this.giantIsland && this.giantIsland.giantMaimais && this.giantIsland.giantMaimais[0]) {
      this.giantIsland.giantMaimais[0].setTalking(false);
    }
    this.ui.hideDialogue();
    this.giantIntro.active = false;
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this.currentArea = 'sky';
      this.sound.setBgmMode('default');
      this.ui.hideSliderTimer();
      this.player.setScene(this.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.scene);
      }

      const garden = this.world.gardenIsland;
      const groundPos = garden
        ? garden.getSafeSpot(this.player.position, this.player.radius)
        : new THREE.Vector3(48.4, 8.3, -47.2);
      const dropPos = groundPos.clone();
      dropPos.y += 15.0;

      this.world.updateChunks(
        groundPos,
        0.016,
        this.gameMode === 'guest' && this.network.isConnected,
        this.remoteHeartState,
        this.remoteStarState,
        this.remotePlayer && this.remoteArea === 'sky' ? this.remotePlayer.position : null
      );

      this._syncWingsButtonAndEquip();
      this.player.facingYaw = 0;
      this.player.resetTo(dropPos);
      this.player.velocity.set(0, -6.0, 0);
      this.player.setExpression('fall', 0.7);
      this.player.safeCloud = null;
      this.player.safeFallbackPos.copy(groundPos);
      this.camYaw = 0;
      this.camPitch = 0.36;
      this.camLookTarget.set(dropPos.x, dropPos.y + 0.9, dropPos.z);
      this._updateCamera(1.0);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 240);
  },

  _enterMiniGiantRace() {
    if (this.isAreaTransitioning || this.currentArea === 'mini_giantRace') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.isTouchingGiantRed = false;
    this.isGiantRedAsking = false;
    this.giantRedTalkPhase = 0;
    this._endGiantRaceResultDialogue(false);
    this.ui.hideDialogue();
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this._ensureMiniGiantRace();
      this.miniGiantRace.setNightMode(this.isNightWorld);
      this.currentArea = 'mini_giantRace';
      this.sound.setBgmMode('mini_giantRace');
      this.controls.reset();
      this.player.setScene(this.miniGiantRace.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.miniGiantRace.scene);
        this.remotePlayer.group.visible = false;
        this.remotePlayer.dropShadow.visible = false;
      }

      this._syncWingsButtonAndEquip();
      this.miniGiantRace.startNewRun(this.player);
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

      this.miniGiantRace.updateCamera(this.camera, this.camLookTarget, this.player, 1.0);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 240);
  },

  quitGiantRace() {
    this.isPaused = false;
    if (this.currentArea !== 'mini_giantRace' || this.isAreaTransitioning) return;
    this._returnToGiantIslandFromRace();
  },

  _returnToGiantIslandFromRace(finalRank = null) {
    if (this.isAreaTransitioning || this.currentArea !== 'mini_giantRace') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.4;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this._endGiantRaceResultDialogue(false);
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();

    const hasValidResult = typeof finalRank === 'number' && finalRank >= 1 && finalRank <= 6;
    if (finalRank === 1) {
      this.ownedItems.giant_race_won = true;
      this._saveOwnedItems();
    }

    setTimeout(() => {
      this.currentArea = 'giant_island';
      this.sound.setBgmMode('giant_island');
      this.controls.reset();
      this.ui.hideRaceUI();
      this.ui.hideDialogue();

      this.player.setScene(this.giantIsland.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.giantIsland.scene);
      }

      this.giantIsland.resetMaimais();
      const retPos = this.giantIsland.getStartPosition(this.player.radius);

      this.isTouchingGiantRed = false;
      this.isGiantRedAsking = false;
      this.giantRedTalkPhase = 0;
      this.giantRedTalkCooldown = 2.0;

      const redGiant = this.giantIsland.giantMaimais && this.giantIsland.giantMaimais[0];
      if (hasValidResult && redGiant) {
        const talkX = -19.0;
        const talkZ = 34.5;
        const talkGy = this.giantIsland.getGroundHeightAt(talkX, talkZ);
        redGiant.position.set(talkX, talkGy + redGiant.radius, talkZ);
        redGiant.prevPos.copy(redGiant.position);
        redGiant.deltaPos.set(0, 0, 0);
        redGiant.velocity.set(0, 0, 0);
        redGiant.isGrounded = true;
        redGiant.isPreparingJump = false;
        redGiant.prepareJumpTimer = 0;

        const giantYaw = Math.atan2(retPos.x - redGiant.position.x, retPos.z - redGiant.position.z);
        redGiant.facingYaw = giantYaw;
        redGiant.targetYaw = giantYaw;
        redGiant.rollQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), giantYaw);
        redGiant._syncVisual(0, this.giantIsland);

        this.player.facingYaw = Math.atan2(redGiant.position.x - retPos.x, redGiant.position.z - retPos.z);
        this.player.resetTo(retPos);
        this.camYaw = giantYaw;
        this.camPitch = 0.24;
      } else {
        this.player.facingYaw = 0;
        this.player.resetTo(retPos);
        this.camYaw = 0;
        this.camPitch = 0.36;
      }

      this._syncWingsButtonAndEquip();
      this.camLookTarget.set(retPos.x, retPos.y + 0.9, retPos.z);
      this._updateCamera(1.0);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;

      if (hasValidResult) {
        this._startGiantRaceResultDialogue(finalRank, retPos);
      }
    }, 240);
  },

  _enterMiniSkySlider() {
    if (this.isAreaTransitioning || this.currentArea === 'mini_skySlider') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this._ensureMiniSkySlider();
      this.currentArea = 'mini_skySlider';
      this.sound.setBgmMode('mini_skySlider');
      this.player.setScene(this.miniSkySlider.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.miniSkySlider.scene);
      }

      this._syncWingsButtonAndEquip();
      this.sliderCamYawOffset = 0;
      this.sliderCamPitchOffset = 0;
      this.miniSkySlider.startNewRun(this.player);

      this.ui.showSliderTimer('00:00.00', false);

      this.camLookTarget.set(this.player.position.x, this.player.position.y + 0.9, this.player.position.z);
      this.miniSkySlider.updateCamera(
        this.camera,
        this.camLookTarget,
        this.player,
        1.0,
        this.sliderCamYawOffset,
        this.sliderCamPitchOffset
      );
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 220);
  },

  _returnToCastleFromSlider() {
    if (this.isAreaTransitioning || this.currentArea === 'castle') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this.currentArea = 'castle';
      this.sound.setBgmMode('default');
      this.ui.hideSliderTimer();
      this.player.setScene(this.castleInterior.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.castleInterior.scene);
      }

      this._syncWingsButtonAndEquip();
      const spawnPos = new THREE.Vector3(0, 4.8, this.castleInterior.portalZ + 3.4);
      this.player.facingYaw = 0;
      this.player.resetTo(spawnPos);
      this.camYaw = 0;
      this.camPitch = 0.24;
      this.camLookTarget.set(spawnPos.x, spawnPos.y + 0.9, spawnPos.z);
      this._updateCamera(1.0);
      this.castleInterior.updateFloorVisibility(this.camera.position, this.camLookTarget);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 240);
  },

  _enterMiniFlyContest() {
    if (this.isAreaTransitioning || this.currentArea === 'mini_flyContest') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this._ensureMiniFlyContest();
      this.currentArea = 'mini_flyContest';
      this.sound.setBgmMode('mini_flyContest');
      this.player.setScene(this.miniFlyContest.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.miniFlyContest.scene);
        this.remotePlayer.group.visible = false;
        this.remotePlayer.dropShadow.visible = false;
      }

      this._syncWingsButtonAndEquip();
      this.miniFlyContest.startNewRun(this.player);

      this.ui.hideFlyResult();
      this.ui.showFlyHud(
        this.miniFlyContest.formatDistance(0),
        this.player.airJumpsLeft,
        this.player.getMaxAirJumps()
      );

      this.camLookTarget.set(this.player.position.x, this.player.position.y + 0.9, this.player.position.z);
      this.miniFlyContest.updateCamera(this.camera, this.camLookTarget, this.player, 1.0);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 220);
  },

  _returnToCastleFromFlyContest() {
    if (this.isAreaTransitioning || this.currentArea === 'castle') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this.currentArea = 'castle';
      this.sound.setBgmMode('default');
      this.ui.hideFlyHud();
      this.ui.hideFlyResult();
      this.player.setScene(this.castleInterior.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.castleInterior.scene);
      }

      this._syncWingsButtonAndEquip();
      const fx = this.castleInterior.flyPortalX;
      const fz = this.castleInterior.flyPortalZ;
      const fLen = Math.hypot(fx, fz) || 1;
      const spawnDist = Math.max(2.0, fLen - 3.4);
      const spawnPos = new THREE.Vector3((fx / fLen) * spawnDist, 4.8, (fz / fLen) * spawnDist);
      const faceYaw = Math.atan2(-fx, -fz);
      this.player.facingYaw = faceYaw;
      this.player.resetTo(spawnPos);
      this.camYaw = faceYaw;
      this.camPitch = 0.24;
      this.camLookTarget.set(spawnPos.x, spawnPos.y + 0.9, spawnPos.z);
      this._updateCamera(1.0);
      this.castleInterior.updateFloorVisibility(this.camera.position, this.camLookTarget);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 240);
  },

  _enterMiniPinball() {
    if (this.isAreaTransitioning || this.currentArea === 'mini_pinball') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this._ensureMiniPinball();
      this.currentArea = 'mini_pinball';
      this.sound.setBgmMode('mini_pinball');
      this.player.setScene(this.miniPinball.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.miniPinball.scene);
        this.remotePlayer.group.visible = false;
        this.remotePlayer.dropShadow.visible = false;
      }

      this._syncWingsButtonAndEquip();
      this.controls.reset();
      this.miniPinball.startNewRun(this.player);

      this.ui.hidePinballUI();
      this.ui.updatePinballUI('0', 0, 1.0, false, 'launch_ready', 0, null, 0);

      this.camLookTarget.set(this.player.position.x, this.player.position.y + 0.9, 0);
      this.miniPinball.updateCamera(this.camera, this.camLookTarget, this.player, 1.0);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 220);
  },

  retryPinball() {
    if (this.isAreaTransitioning || this.currentArea !== 'mini_pinball') return;
    this.isAreaTransitioning = true;
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();

    setTimeout(() => {
      this.controls.reset();
      this.miniPinball.startNewRun(this.player);
      this.ui.hidePinballUI();
      this.ui.updatePinballUI('0', 0, 1.0, false, 'launch_ready', 0, null, 0);
      this.camLookTarget.set(this.player.position.x, this.player.position.y + 0.9, 0);
      this.miniPinball.updateCamera(this.camera, this.camLookTarget, this.player, 1.0);
      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 180);
  },

  returnToCastleFromPinball() {
    if (this.isAreaTransitioning || this.currentArea === 'castle') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this.currentArea = 'castle';
      this.sound.setBgmMode('default');
      this.controls.reset();
      this.ui.hidePinballUI();
      this.player.setScene(this.castleInterior.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.castleInterior.scene);
      }

      this._syncWingsButtonAndEquip();
      const px = this.castleInterior.pinballPortalX;
      const pz = this.castleInterior.pinballPortalZ;
      const pLen = Math.hypot(px, pz) || 1;
      const spawnDist = Math.max(2.0, pLen - 3.4);
      const spawnPos = new THREE.Vector3((px / pLen) * spawnDist, 4.8, (pz / pLen) * spawnDist);
      const faceYaw = Math.atan2(-px, -pz);
      this.player.facingYaw = faceYaw;
      this.player.resetTo(spawnPos);
      this.camYaw = faceYaw;
      this.camPitch = 0.24;
      this.camLookTarget.set(spawnPos.x, spawnPos.y + 0.9, spawnPos.z);
      this._updateCamera(1.0);
      this.castleInterior.updateFloorVisibility(this.camera.position, this.camLookTarget);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 240);
  },

  _enterMiniHideSeek() {
    if (this.isAreaTransitioning || this.currentArea === 'mini_hideSeek') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.ui.hideDialogue();
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this._ensureMiniHideSeek();
      this.currentArea = 'mini_hideSeek';
      this.sound.setBgmMode('mini_hideSeek');
      this.player.setScene(this.miniHideSeek.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.miniHideSeek.scene);
        this.remotePlayer.group.visible = false;
        this.remotePlayer.dropShadow.visible = false;
      }

      this.controls.reset();
      this.miniHideSeek.prepareTimeSelection(this.player);
      this._syncWingsButtonAndEquip();

      this.ui.hideHideSeekUI();
      this.ui.hideRaceCenterBanner();
      this.ui.showHideSeekTimeSelect();

      this.camLookTarget.set(this.player.position.x, this.player.position.y + 0.9, this.player.position.z);
      this.miniHideSeek.updateCamera(this.camera, this.camLookTarget, this.player, 1.0);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 220);
  },

  startHideSeekWithTime(timeOfDay) {
    if (this.currentArea !== 'mini_hideSeek' || !this.miniHideSeek) return;
    this.ui.hideHideSeekTimeSelect();
    this.controls.reset();
    this.miniHideSeek.startNewRun(this.player, timeOfDay);
    this._syncWingsButtonAndEquip();
    this.ui.updateHideSeekUI(90, 0, 0, false);
    this.ui.showRaceCenterBanner('3', 'count', '');
    this.camLookTarget.set(this.player.position.x, this.player.position.y + 0.9, this.player.position.z);
    this.miniHideSeek.updateCamera(this.camera, this.camLookTarget, this.player, 1.0);
  },

  cancelHideSeekTimeSelect() {
    if (this.currentArea !== 'mini_hideSeek') return;
    this.ui.hideHideSeekTimeSelect();
    this.returnToCastleFromHideSeek();
  },

  quitHideSeek() {
    this.isPaused = false;
    if (this.currentArea !== 'mini_hideSeek' || this.isAreaTransitioning) return;
    this.returnToCastleFromHideSeek();
  },

  retryHideSeek() {
    if (this.isAreaTransitioning || this.currentArea !== 'mini_hideSeek') return;
    this.isAreaTransitioning = true;
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();

    setTimeout(() => {
      this.controls.reset();
      this.miniHideSeek.prepareTimeSelection(this.player);
      this._syncWingsButtonAndEquip();
      this.ui.hideHideSeekUI();
      this.ui.hideRaceCenterBanner();
      this.ui.showHideSeekTimeSelect();
      this.camLookTarget.set(this.player.position.x, this.player.position.y + 0.9, this.player.position.z);
      this.miniHideSeek.updateCamera(this.camera, this.camLookTarget, this.player, 1.0);
      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 180);
  },

  returnToCastleFromHideSeek() {
    if (this.isAreaTransitioning || this.currentArea === 'castle') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this.currentArea = 'castle';
      this.sound.setBgmMode('default');
      this.controls.reset();
      this.ui.hideHideSeekUI();
      this.ui.hideRaceCenterBanner();
      this.player.setScene(this.castleInterior.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.castleInterior.scene);
      }

      this._syncWingsButtonAndEquip();
      const hx = this.castleInterior.hideSeekPortalX;
      const hz = this.castleInterior.hideSeekPortalZ;
      const hLen = Math.hypot(hx, hz) || 1;
      const spawnDist = Math.max(2.0, hLen - 3.4);
      const spawnPos = new THREE.Vector3((hx / hLen) * spawnDist, 4.8, (hz / hLen) * spawnDist);
      const faceYaw = Math.atan2(-hx, -hz);
      this.player.facingYaw = faceYaw;
      this.player.resetTo(spawnPos);
      this.camYaw = faceYaw;
      this.camPitch = 0.24;
      this.camLookTarget.set(spawnPos.x, spawnPos.y + 0.9, spawnPos.z);
      this._updateCamera(1.0);
      this.castleInterior.updateFloorVisibility(this.camera.position, this.camLookTarget);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 240);
  },

  _enterRainLand() {
    if (this.isAreaTransitioning || this.currentArea === 'rain_land') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.isPinkAsking = false;
    this.isStarAsking = false;
    this.isShopAsking = false;
    this.isRainCloudAsking = false;
    this.isRainExitAsking = false;
    this.isWhiteMagicAsking = false;
    this.isTouchingRainCloud = false;
    this.isTouchingRainExit = false;
    this.isTouchingWhite = false;
    this.isTouchingRainStar = false;
    this.isTouchingRainHeart = false;
    this.whiteTalk.active = false;
    this.whiteTalk.index = 0;
    this.rainStarTalk.active = false;
    this.rainStarTalk.index = 0;
    this.rainHeartTalk.active = false;
    this.rainHeartTalk.index = 0;
    if (this.rainLand) {
      this.rainLand.resetBuddies();
    }
    this.ui.hideDialogue();
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this._ensureRainLand();
      this.currentArea = 'rain_land';
      this.sound.setBgmMode('rain_land');
      this.ui.hideSliderTimer();
      this.player.setScene(this.rainLand.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.rainLand.scene);
      }

      this._syncWingsButtonAndEquip();
      const spawnPos = this.rainLand.getStartPosition(this.player.radius);
      spawnPos.y += 2.2;
      const lookYaw = Math.atan2(
        this.rainLand.exitPoint.x - spawnPos.x,
        this.rainLand.exitPoint.z - spawnPos.z
      );
      this.player.facingYaw = lookYaw;
      this.player.resetTo(spawnPos);
      this.camYaw = lookYaw + Math.PI;
      this.camPitch = 0.28;
      this.camLookTarget.set(spawnPos.x, spawnPos.y + 0.9, spawnPos.z);
      this._updateCamera(1.0);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 240);
  },

  _exitRainLandToWorld() {
    if (this.isAreaTransitioning || this.currentArea !== 'rain_land') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.4;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.isRainCloudAsking = false;
    this.isRainExitAsking = false;
    this.isWhiteMagicAsking = false;
    this.isTouchingRainExit = false;
    this.isTouchingWhite = false;
    this.isTouchingRainStar = false;
    this.isTouchingRainHeart = false;
    this.whiteTalk.active = false;
    this.whiteTalk.index = 0;
    this.rainStarTalk.active = false;
    this.rainStarTalk.index = 0;
    this.rainHeartTalk.active = false;
    this.rainHeartTalk.index = 0;
    if (this.rainLand) {
      this.rainLand.heartTalking = false;
      this.rainLand.starTalking = false;
      if (this.rainLand.whiteBuddy) {
        this.rainLand.whiteBuddy.setTalking(false);
      }
    }
    this.ui.hideDialogue();
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this.currentArea = 'sky';
      this.sound.setBgmMode('default');
      this.ui.hideSliderTimer();
      this.player.setScene(this.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.scene);
      }

      const rainCloud = this.world.rainCloud;
      const safePos = rainCloud
        ? new THREE.Vector3(
            rainCloud.position.x,
            rainCloud.position.y + 1.15 + this.player.radius + 0.5,
            rainCloud.position.z + 5.2
          )
        : new THREE.Vector3(0, 6.8, -100.8);

      this.world.updateChunks(
        safePos,
        0.016,
        this.gameMode === 'guest' && this.network.isConnected,
        this.remoteHeartState,
        this.remoteStarState,
        this.remotePlayer && this.remoteArea === 'sky' ? this.remotePlayer.position : null
      );

      this._syncWingsButtonAndEquip();
      this.isTouchingRainCloud = true;
      this.player.facingYaw = 0;
      this.player.resetTo(safePos);
      this.player.safeCloud = null;
      this.player.safeFallbackPos.copy(safePos);
      this.camYaw = 0;
      this.camPitch = 0.36;
      this.camLookTarget.set(safePos.x, safePos.y + 0.9, safePos.z);
      this._updateCamera(1.0);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 240);
  },

  _enterMiniMagicBroom() {
    if (this.isAreaTransitioning || this.currentArea === 'mini_magicBroom') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.isWhiteMagicAsking = false;
    this.isTouchingWhite = false;
    this.whiteTalk.active = false;
    this.rainStarTalk.active = false;
    this.rainHeartTalk.active = false;
    this.ui.hideDialogue();
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();

    setTimeout(() => {
      this._ensureMiniMagicBroom();
      this.currentArea = 'mini_magicBroom';
      this.controls.reset();
      this.player.setScene(this.rainLand.scene);
      if (this.remotePlayer) {
        this.remotePlayer.group.visible = false;
        this.remotePlayer.dropShadow.visible = false;
      }

      this.rainLand.setMiniGameMode(true);
      this.miniMagicBroom.startNewRun(this.player);
      this._syncWingsButtonAndEquip();

      this.ui.hideBroomUI();
      this.ui.showDialogue(
        '輪っかをじゅんばんにくぐってみるのじゃ。\nけっこうむずかしいぞ',
        0,
        'white',
        false,
        'うん',
        'またこんど',
        true
      );

      this.miniMagicBroom.updateCamera(this.camera, this.camLookTarget, this.player, this.controls, 1.0);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 240);
  },

  quitMagicBroom() {
    this.isPaused = false;
    if (this.currentArea !== 'mini_magicBroom' || this.isAreaTransitioning) return;
    this._returnToRainLandFromBroom(false);
  },

  _returnToRainLandFromBroom(cleared = false) {
    if (this.isAreaTransitioning || this.currentArea !== 'mini_magicBroom') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.4;
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();

    setTimeout(() => {
      this.currentArea = 'rain_land';
      this.controls.reset();
      this.ui.hideBroomUI();
      this.ui.hideDialogue();

      this.miniMagicBroom.broomGroup.visible = false;
      if (this.miniMagicBroom.broomReflGroup) {
        this.miniMagicBroom.broomReflGroup.visible = false;
      }
      for (const r of this.miniMagicBroom.rings) {
        r.group.visible = false;
      }
      this.rainLand.setMiniGameMode(false);

      const gazeboTopY = 2.2 - 0.35;
      const gazeboFrontPos = new THREE.Vector3(-48.0, gazeboTopY + this.player.radius, -37.5);
      this.player.facingYaw = Math.PI;
      this.player.resetTo(gazeboFrontPos);

      this._syncWingsButtonAndEquip();
      this.camYaw = 0;
      this.camPitch = 0.28;
      this.camLookTarget.set(gazeboFrontPos.x, gazeboFrontPos.y + 0.9, gazeboFrontPos.z);
      this._updateCamera(1.0);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;

      if (cleared) {
        this.ownedItems.magic_broom_cleared = true;
        this._saveOwnedItems();
        this.whiteBroomClearTalk = true;
        if (this.rainLand.whiteBuddy) {
          this.rainLand.whiteBuddy.setTalking(true);
          this.rainLand.whiteBuddy.setExpression('happy', 5.0);
        }
        this.ui.showDialogue(
          'なかなか様になっておるぞ。',
          0,
          'white',
          false,
          'うん',
          'またこんど',
          true
        );
      }
    }, 240);
  },

  _enterMiniMagicalGrandPrix() {
    if (this.isAreaTransitioning || this.currentArea === 'mini_magicalGrandPrix') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.ui.hideDialogue();
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this._ensureMiniMagicalGrandPrix();
      this.currentArea = 'mini_magicalGrandPrix';
      this.sound.setBgmMode('mini_magicalGrandPrix');
      this.controls.reset();
      this.player.setScene(this.miniMagicalGrandPrix.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.miniMagicalGrandPrix.scene);
        this.remotePlayer.group.visible = false;
        this.remotePlayer.dropShadow.visible = false;
      }

      this.miniMagicalGrandPrix.startNewRun(this.player);
      this._syncWingsButtonAndEquip();
      this.ui.hideGrandPrixUI();
      this.ui.showGrandPrixIntro(this.miniMagicalGrandPrix.record.top3);

      this.miniMagicalGrandPrix.updateCamera(this.camera, this.camLookTarget, this.player, this.controls, 1.0);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 220);
  },

  retryMagicalGrandPrix() {
    if (this.isAreaTransitioning || this.currentArea !== 'mini_magicalGrandPrix') return;
    this.isAreaTransitioning = true;
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();

    setTimeout(() => {
      this.controls.reset();
      this.miniMagicalGrandPrix.startNewRun(this.player);
      this._syncWingsButtonAndEquip();
      this.ui.hideGrandPrixUI();
      this.ui.showGrandPrixIntro(this.miniMagicalGrandPrix.record.top3);
      this.miniMagicalGrandPrix.updateCamera(this.camera, this.camLookTarget, this.player, this.controls, 1.0);
      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 180);
  },

  startMagicalGrandPrixRace() {
    if (this.isAreaTransitioning || this.currentArea !== 'mini_magicalGrandPrix') return;
    if (!this.miniMagicalGrandPrix || this.miniMagicalGrandPrix.runState !== 'intro') return;
    this.controls.reset();
    this.ui.hideGrandPrixIntro();
    this.miniMagicalGrandPrix.beginCountdown();
    this.ui.updateGrandPrixUI(0, this.miniMagicalGrandPrix.rings.length, '00:00.00', 8, false, false);
    this.ui.showRaceCenterBanner('3', 'count', '');
  },

  quitMagicalGrandPrix() {
    this.isPaused = false;
    if (this.currentArea !== 'mini_magicalGrandPrix' || this.isAreaTransitioning) return;
    this.returnToCastleFromGrandPrix();
  },

  returnToCastleFromGrandPrix() {
    if (this.isAreaTransitioning || this.currentArea === 'castle') return;
    this.isAreaTransitioning = true;
    this.areaPortalCooldown = 1.2;
    this.player.isRidingPartner = false;
    this._ridingGiantMaimai = null;
    this.giantIntro.active = false;
    this.ui.setRespawnFlash(true);
    this.sound.playRespawn();
    this.sendSe('respawn');

    setTimeout(() => {
      this.currentArea = 'castle';
      this.sound.setBgmMode('default');
      this.controls.reset();
      this.ui.hideGrandPrixUI();
      this.player.setScene(this.castleInterior.scene);
      if (this.remotePlayer) {
        this.remotePlayer.setScene(this.castleInterior.scene);
      }

      this._syncWingsButtonAndEquip();
      const gx = this.castleInterior.grandPrixPortalX;
      const gz = this.castleInterior.grandPrixPortalZ;
      const gLen = Math.hypot(gx, gz) || 1;
      const spawnDist = Math.max(2.0, gLen - 3.4);
      const spawnPos = new THREE.Vector3((gx / gLen) * spawnDist, 4.8, (gz / gLen) * spawnDist);
      const faceYaw = Math.atan2(-gx, -gz);
      this.player.facingYaw = faceYaw;
      this.player.resetTo(spawnPos);
      this.camYaw = faceYaw;
      this.camPitch = 0.24;
      this.camLookTarget.set(spawnPos.x, spawnPos.y + 0.9, spawnPos.z);
      this._updateCamera(1.0);
      this.castleInterior.updateFloorVisibility(this.camera.position, this.camLookTarget);
      this.sendStatePacket();

      this.ui.setRespawnFlash(false);
      this.isAreaTransitioning = false;
    }, 240);
  }
});
