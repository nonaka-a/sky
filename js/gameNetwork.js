Object.assign(MaimaiGame.prototype, {
  _updateWarpPartnerVisibility() {
    const canWarp =
      this.gameMode !== 'solo' &&
      this.network.isConnected &&
      !!this.remotePlayer &&
      this.currentArea !== 'mini_skySlider' &&
      this.remoteArea !== 'mini_skySlider' &&
      this.currentArea !== 'mini_flyContest' &&
      this.remoteArea !== 'mini_flyContest' &&
      this.currentArea !== 'mini_pinball' &&
      this.remoteArea !== 'mini_pinball' &&
      this.currentArea !== 'mini_giantRace' &&
      this.remoteArea !== 'mini_giantRace' &&
      this.currentArea !== 'mini_hideSeek' &&
      this.remoteArea !== 'mini_hideSeek' &&
      this.currentArea !== 'mini_magicalGrandPrix' &&
      this.remoteArea !== 'mini_magicalGrandPrix';
    this.ui.updateWarpPartnerVisibility(canWarp);
  },

  _getRemoteSoundScale() {
    if (!this.remotePlayer || this.remoteArea !== this.currentArea) return 0;
    const dist = this.player.position.distanceTo(this.remotePlayer.position);
    if (dist > 75) return 0;
    return THREE.MathUtils.clamp(1 - dist / 80, 0.18, 0.8);
  },

  sendSe(name) {
    if (this.network.isConnected) {
      this.network.send({ type: 'se', name });
    }
  },

  sendStatePacket() {
    if (this.gameMode === 'solo' || !this.network.isConnected) return;
    const p = this.player.position;
    const v = this.player.velocity;
    const q = this.player.rollQuat;
    const payload = {
      type: 'state',
      ar: this.currentArea,
      p: [p.x, p.y, p.z],
      v: [v.x, v.y, v.z],
      q: [q.x, q.y, q.z, q.w],
      sq: this.player.squashY,
      ex: this.player.expression,
      g: this.player.isGrounded,
      rd: this.player.isRidingPartner ? 1 : 0,
      cg: this.player.isChargingJump ? 1 : 0,
      wg: this.player.hasWingsEquipped ? 1 : 0,
      ch: this.player.chatText
    };
    if (this.gameMode === 'host') {
      payload.wt = this.world.time;
      payload.heart = this.world.heartBuddy.getSyncState();
      payload.star = this.world.starBuddy.getSyncState();
      if (this.currentArea === 'giant_island' || this.remoteArea === 'giant_island') {
        payload.giant = this._ensureGiantIsland().getSyncState();
      }
    }
    this.network.send(payload);
  },

  _syncNetwork(dt) {
    if (this.gameMode === 'solo' || !this.network.isConnected) return;

    this.netSendTimer += dt;
    if (this.netSendTimer >= 0.033) {
      this.netSendTimer = 0;
      this.sendStatePacket();
    }
  },

  _bindNetworkEvents() {
    this.network.onConnected = () => {
      const partnerTheme = this.gameMode === 'host' ? 'yellow' : 'red';
      this._spawnRemotePlayer(partnerTheme);

      this.ui.setPartnerStatus('2人プレイ中', true);
      this._updateWarpPartnerVisibility();

      if (this.gameMode === 'host') {
        this.ui.showToast('きいろまいまいが遊びに来たよ！', 3.2);
        this.sound.playHeartGreet();
        this.network.send({
          type: 'welcome',
          wt: this.world.time,
          nw: this.isNightWorld ? 1 : 0,
          ar: this.currentArea,
          hp: [this.player.position.x, this.player.position.y, this.player.position.z],
          hc: this.player.chatText,
          wg: this.player.hasWingsEquipped ? 1 : 0,
          heart: this.world.heartBuddy.getSyncState(),
          star: this.world.starBuddy.getSyncState(),
          giant: this.currentArea === 'giant_island' ? this.giantIsland.getSyncState() : null
        });
      } else if (this.gameMode === 'guest') {
        this.ui.showToast('あかまいまいと合流しました！', 3.0);
        this.sound.playHeartGreet();
      }
    };

    this.network.onDisconnected = () => {
      this._removeRemotePlayer();
      this.player.isRidingPartner = false;
      this.remoteArea = 'sky';
      this.ui.updateWarpPartnerVisibility(false);
      this.ui.setPartnerStatus('あいてが退出しました', false);

      if (this.gameMode === 'guest' && this.isPlaying) {
        this.ui.showToast('ホストとの通信が切れました', 3.5);
      } else if (this.gameMode === 'host' && this.isPlaying) {
        this.ui.showToast('きいろまいまいが退出しました', 3.0);
      }
    };

    this.network.onData = (data) => {
      if (!data || !data.type) return;

      if (data.type === 'welcome' && this.gameMode === 'guest') {
        this.world.syncTime(data.wt);
        if (typeof data.nw !== 'undefined') {
          this.setNightWorld(!!data.nw, false);
        }
        this.remoteHeartState = data.heart;
        this.remoteStarState = data.star;
        if (data.giant) this.remoteGiantState = data.giant;
        const hostArea =
          data.ar === 'castle'
            ? 'castle'
            : data.ar === 'sun_moon'
              ? 'sun_moon'
              : data.ar === 'giant_island'
                ? 'giant_island'
                : data.ar === 'rain_land'
                  ? 'rain_land'
                  : data.ar === 'mini_skySlider'
                    ? 'mini_skySlider'
                    : 'sky';
        this.remoteArea = hostArea;

        if (hostArea === 'castle') {
          this._ensureCastleInterior();
          this.currentArea = 'castle';
          this.ui.hideSliderTimer();
          this.player.setScene(this.castleInterior.scene);
          if (this.remotePlayer) this.remotePlayer.setScene(this.castleInterior.scene);
          const spawnPos = data.hp
            ? new THREE.Vector3(data.hp[0] + 1.2, Math.max(0.6, data.hp[1]), data.hp[2] - 0.8)
            : new THREE.Vector3(1.2, 0.6, 10.5);
          this.player.resetTo(spawnPos);
          this.camLookTarget.set(spawnPos.x, spawnPos.y + 0.9, spawnPos.z);
        } else if (hostArea === 'sun_moon') {
          this._ensureSunMoonSpace();
          this.sunMoonSpace.syncNightState(this.isNightWorld);
          this.currentArea = 'sun_moon';
          this.ui.hideSliderTimer();
          this.player.setScene(this.sunMoonSpace.scene);
          if (this.remotePlayer) this.remotePlayer.setScene(this.sunMoonSpace.scene);
          const spawnPos = data.hp
            ? new THREE.Vector3(data.hp[0] + 1.2, Math.max(this.player.radius, data.hp[1]), data.hp[2] - 0.8)
            : this.sunMoonSpace.getSpawnPosition(this.player.radius);
          this.player.resetTo(spawnPos);
          this.camLookTarget.set(spawnPos.x, spawnPos.y + 0.9, spawnPos.z);
        } else if (hostArea === 'giant_island') {
          this._ensureGiantIsland();
          this.currentArea = 'giant_island';
          this.sound.setBgmMode('giant_island');
          this.ui.hideSliderTimer();
          this.player.setScene(this.giantIsland.scene);
          if (this.remotePlayer) this.remotePlayer.setScene(this.giantIsland.scene);
          if (data.giant) {
            this.giantIsland.applySyncState(data.giant, 1.0);
          }
          const spawnPos = data.hp
            ? new THREE.Vector3(data.hp[0] + 1.4, data.hp[1] + 1.0, data.hp[2])
            : this.giantIsland.getStartPosition(this.player.radius);
          this.player.resetTo(spawnPos);
          this.camLookTarget.set(spawnPos.x, spawnPos.y + 0.9, spawnPos.z);
        } else if (hostArea === 'rain_land') {
          this._ensureRainLand();
          this.currentArea = 'rain_land';
          this.sound.setBgmMode('rain_land');
          this.ui.hideSliderTimer();
          this.player.setScene(this.rainLand.scene);
          if (this.remotePlayer) this.remotePlayer.setScene(this.rainLand.scene);
          const spawnPos = data.hp
            ? new THREE.Vector3(data.hp[0] + 1.4, Math.max(this.rainLand.floorY + this.player.radius, data.hp[1]), data.hp[2])
            : this.rainLand.getStartPosition(this.player.radius);
          this.player.resetTo(spawnPos);
          this.camLookTarget.set(spawnPos.x, spawnPos.y + 0.9, spawnPos.z);
        } else if (hostArea === 'mini_skySlider') {
          this._ensureMiniSkySlider();
          this.currentArea = 'mini_skySlider';
          this.sound.setBgmMode('mini_skySlider');
          this.player.setScene(this.miniSkySlider.scene);
          if (this.remotePlayer) this.remotePlayer.setScene(this.miniSkySlider.scene);
          this.miniSkySlider.startNewRun(this.player);
          this.ui.showSliderTimer('00:00.00', false);
        } else if (data.hp) {
          this.ui.hideSliderTimer();
          const spawnPos = new THREE.Vector3(data.hp[0] + 1.4, data.hp[1] + 2.2, data.hp[2]);
          this.world.updateChunks(spawnPos, 0.016, true, this.remoteHeartState, this.remoteStarState);
          this.player.resetTo(spawnPos);
          this.player.safeFallbackPos.copy(spawnPos);
        }

        this._syncWingsButtonAndEquip();

        if (this.remotePlayer && data.hp) {
          this.remotePlayer.position.set(data.hp[0], data.hp[1], data.hp[2]);
          this.remotePlayer.remoteTargetPos.set(data.hp[0], data.hp[1], data.hp[2]);
          if (typeof data.wg !== 'undefined') {
            this.remotePlayer.setWingsEquipped(!!data.wg);
          }
          if (typeof data.hc === 'string') {
            this.remotePlayer.setChatText(data.hc);
          }
        }
      } else if (data.type === 'night_mode') {
        const nextNight = !!data.nw;
        this.setNightWorld(nextNight, false);
        if (this.isPlaying) {
          this.ui.showToast(nextNight ? '空が夜になったよ！' : '空が昼になったよ！', 2.8);
          this.sound.playStarWin(0.8);
        }
      } else if (data.type === 'state') {
        if (data.ar) {
          this.remoteArea =
            data.ar === 'castle'
              ? 'castle'
              : data.ar === 'sun_moon'
                ? 'sun_moon'
                : data.ar === 'giant_island'
                  ? 'giant_island'
                  : data.ar === 'rain_land'
                    ? 'rain_land'
                    : data.ar === 'mini_skySlider'
                      ? 'mini_skySlider'
                      : data.ar === 'mini_flyContest'
                        ? 'mini_flyContest'
                        : data.ar === 'mini_pinball'
                          ? 'mini_pinball'
                          : data.ar === 'mini_giantRace'
                            ? 'mini_giantRace'
                            : data.ar === 'mini_hideSeek'
                              ? 'mini_hideSeek'
                              : data.ar === 'mini_magicalGrandPrix'
                                ? 'mini_magicalGrandPrix'
                                : 'sky';
        }
        if (this.remotePlayer) {
          this.remotePlayer.applyRemoteState(data);
        }
        if (this.gameMode === 'guest') {
          this.world.syncTime(data.wt);
          if (data.heart) {
            this.remoteHeartState = data.heart;
          }
          if (data.star) {
            this.remoteStarState = data.star;
          }
          if (data.giant) {
            this.remoteGiantState = data.giant;
          }
        }
      } else if (data.type === 'star_tag' && this.gameMode === 'host') {
        if (data.action === 'start' && this.world.starBuddy.tagState !== 'chasing' && this.world.starBuddy.tagState !== 'preparing') {
          const triggerPos = this.remotePlayer ? this.remotePlayer.position : this.player.position;
          this.world.starBuddy.startTagPrepare(triggerPos, this.world);
          this.isStarAsking = false;
          this.ui.showDialogue('じゃあ、鬼ごっこしよう！', 4.0, 'star', false);
          this.sound.playStarGreet();
          this.network.send({ type: 'star_msg', msg: 'じゃあ、鬼ごっこしよう！', se: 'star' });
        } else if (data.action === 'catch' && this.world.starBuddy.tagState === 'chasing') {
          this._finishStarTag(true);
        }
      } else if (data.type === 'star_msg' && this.gameMode === 'guest') {
        this.isStarAsking = false;
        this.ui.showDialogue(data.msg, 4.5, 'star', false);
        if (data.se === 'star_win') this.sound.playStarWin();
        else if (data.se === 'star') this.sound.playStarGreet();
      } else if (data.type === 'dj') {
        if (this.remotePlayer && this.remoteArea === this.currentArea) {
          this.remotePlayer.spawnDoubleJumpRing();
          if (this.remotePlayer.hasWingsEquipped) {
            this.remotePlayer.triggerWingFlap();
          }
          const scale = this._getRemoteSoundScale();
          if (scale > 0) {
            if (this.remotePlayer.hasWingsEquipped) this.sound.playWingFlap(scale);
            else this.sound.playDoubleJump(scale);
          }
        }
      } else if (data.type === 'sj') {
        if (this.remotePlayer && this.remoteArea === this.currentArea) {
          this.remotePlayer.spawnSuperJumpEffect(!!data.max);
        }
      } else if (data.type === 'se') {
        const scale = this._getRemoteSoundScale();
        if (scale <= 0) return;
        if (data.name === 'jump') this.sound.playJump(scale);
        else if (data.name === 'wing') this.sound.playWingFlap(scale);
        else if (data.name === 'gummy_ready') this.sound.playGummyChargeMax(scale);
        else if (data.name === 'gummy_jump') this.sound.playGummyJump(false, scale);
        else if (data.name === 'gummy_max') this.sound.playGummyJump(true, scale);
        else if (data.name === 'bounce') this.sound.playBounce(scale);
        else if (data.name === 'land') this.sound.playLand(scale);
        else if (data.name === 'respawn') this.sound.playRespawn(scale);
        else if (data.name === 'heart') this.sound.playHeartGreet(scale);
        else if (data.name === 'star') this.sound.playStarGreet(scale);
        else if (data.name === 'star_win') this.sound.playStarWin(scale);
      }
    };
  },

  _spawnRemotePlayer(colorTheme) {
    if (this.remotePlayer) {
      this.remotePlayer.dispose();
    }
    this.remotePlayer = new Player(this._getActiveScene(), {
      colorTheme,
      isRemote: true
    });
    this.remotePlayer.resetTo(this.player.position.clone().add(new THREE.Vector3(1.5, 1.0, 0)));
  },

  _removeRemotePlayer() {
    if (this.remotePlayer) {
      this.remotePlayer.dispose();
      this.remotePlayer = null;
    }
    this.remoteHeartState = null;
    this.remoteStarState = null;
    this.remoteGiantState = null;
    this.ui.hideRemoteBubble();
  },

  warpToPartner() {
    if (
      !this.remotePlayer ||
      this.beanstalkCutscene.active ||
      this.currentArea === 'mini_skySlider' ||
      this.remoteArea === 'mini_skySlider' ||
      this.currentArea === 'mini_flyContest' ||
      this.remoteArea === 'mini_flyContest' ||
      this.currentArea === 'mini_pinball' ||
      this.remoteArea === 'mini_pinball' ||
      this.currentArea === 'mini_giantRace' ||
      this.remoteArea === 'mini_giantRace' ||
      this.currentArea === 'mini_hideSeek' ||
      this.remoteArea === 'mini_hideSeek' ||
      this.currentArea === 'mini_magicalGrandPrix' ||
      this.remoteArea === 'mini_magicalGrandPrix'
    ) return;
    this.ui.setRespawnFlash(true);
    this._ridingGiantMaimai = null;
    this.isTouchingGiantRed = false;
    this.isGiantRedAsking = false;
    this.giantRedTalkPhase = 0;
    this.isTouchingRainCloud = false;
    this.isTouchingRainExit = false;
    this.isRainCloudAsking = false;
    this.isRainExitAsking = false;
    this.isTouchingSunMoon = false;
    this.isSunMoonAsking = false;
    this.sunMoonTalkPhase = 0;
    this.ui.hideDialogue();
    this.giantIntro.active = false;

    if (this.remoteArea === 'castle') {
      this._ensureCastleInterior();
      this.currentArea = 'castle';
      this.sound.setBgmMode('default');
      this.ui.hideSliderTimer();
      this.player.setScene(this.castleInterior.scene);
      this.remotePlayer.setScene(this.castleInterior.scene);
      const rp = this.remotePlayer.position;
      const clampedDist = Math.min(this.castleInterior.floorRadius - 2.0, Math.hypot(rp.x, rp.z));
      const ang = Math.atan2(rp.z, rp.x);
      const target = new THREE.Vector3(
        Math.cos(ang) * clampedDist,
        Math.max(this.player.radius, rp.y + 0.8),
        Math.sin(ang) * clampedDist
      );
      this._syncWingsButtonAndEquip();
      this.player.resetTo(target);
      this.camLookTarget.set(target.x, target.y + 0.9, target.z);
    } else if (this.remoteArea === 'sun_moon') {
      this._ensureSunMoonSpace();
      this.sunMoonSpace.syncNightState(this.isNightWorld);
      this.currentArea = 'sun_moon';
      this.sound.setBgmMode('default');
      this.ui.hideSliderTimer();
      this.player.setScene(this.sunMoonSpace.scene);
      this.remotePlayer.setScene(this.sunMoonSpace.scene);
      const rp = this.remotePlayer.position;
      const clampedDist = Math.min(this.sunMoonSpace.cloudRadius - 2.0, Math.hypot(rp.x, rp.z));
      const ang = Math.atan2(rp.z, rp.x);
      const target = new THREE.Vector3(
        Math.cos(ang) * clampedDist,
        Math.max(this.player.radius, rp.y + 0.8),
        Math.sin(ang) * clampedDist
      );
      this._syncWingsButtonAndEquip();
      this.player.resetTo(target);
      this.camLookTarget.set(target.x, target.y + 0.9, target.z);
    } else if (this.remoteArea === 'giant_island') {
      this._ensureGiantIsland();
      this.currentArea = 'giant_island';
      this.sound.setBgmMode('giant_island');
      this.ui.hideSliderTimer();
      this.player.setScene(this.giantIsland.scene);
      this.remotePlayer.setScene(this.giantIsland.scene);
      const rp = this.remotePlayer.position;
      const groundY = this.giantIsland.getGroundHeightAt(rp.x, rp.z);
      const target = new THREE.Vector3(
        rp.x,
        Math.max(groundY + this.player.radius + 0.5, rp.y + 1.5),
        rp.z
      );
      this._syncWingsButtonAndEquip();
      this.player.resetTo(target);
      this.camLookTarget.set(target.x, target.y + 0.9, target.z);
    } else if (this.remoteArea === 'rain_land') {
      this._ensureRainLand();
      this.currentArea = 'rain_land';
      this.sound.setBgmMode('rain_land');
      this.ui.hideSliderTimer();
      this.player.setScene(this.rainLand.scene);
      this.remotePlayer.setScene(this.rainLand.scene);
      const rp = this.remotePlayer.position;
      const target = new THREE.Vector3(
        rp.x,
        Math.max(this.rainLand.floorY + this.player.radius + 0.2, rp.y + 1.2),
        rp.z
      );
      this._syncWingsButtonAndEquip();
      this.player.resetTo(target);
      this.camLookTarget.set(target.x, target.y + 0.9, target.z);
    } else if (this.remoteArea === 'mini_skySlider') {
      this._ensureMiniSkySlider();
      this.currentArea = 'mini_skySlider';
      this.sound.setBgmMode('mini_skySlider');
      this.player.setScene(this.miniSkySlider.scene);
      this.remotePlayer.setScene(this.miniSkySlider.scene);
      this._syncWingsButtonAndEquip();
      this.sliderCamYawOffset = 0;
      this.sliderCamPitchOffset = 0;
      this.miniSkySlider.warpToPartnerPosition(this.remotePlayer.position, this.player);
      this.ui.showSliderTimer(
        this.miniSkySlider.formatTime(this.miniSkySlider.elapsedTime),
        this.miniSkySlider.timerFinished
      );
      this.camLookTarget.set(this.player.position.x, this.player.position.y + 0.9, this.player.position.z);
    } else {
      this.currentArea = 'sky';
      this.sound.setBgmMode('default');
      this.ui.hideSliderTimer();
      this.player.setScene(this.scene);
      this.remotePlayer.setScene(this.scene);
      this.camPitch = THREE.MathUtils.clamp(this.camPitch, -0.78, 1.15);
      const target = this.remotePlayer.position.clone().add(new THREE.Vector3(0, 2.0, 0));

      this.world.updateChunks(
        target,
        0.016,
        this.gameMode === 'guest' && this.network.isConnected,
        this.remoteHeartState,
        this.remoteStarState,
        this.remotePlayer.position
      );

      this._syncWingsButtonAndEquip();
      this.player.safeCloud = null;
      this.player.safeFallbackPos.copy(target);
      this.player.resetTo(target);
      this.player.airJumpsLeft = this.player.getMaxAirJumps();
    }

    this.sendStatePacket();
    setTimeout(() => {
      this.ui.setRespawnFlash(false);
    }, 220);
  }
});