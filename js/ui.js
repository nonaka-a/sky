class UIManager {
  constructor(game) {
    this.game = game;

    this.hud = document.getElementById('hud');
    this.sunglassesOverlay = document.getElementById('sunglasses-overlay');
    this.titleScreen = document.getElementById('title-screen');
    this.joinModal = document.getElementById('join-modal');
    this.chatModal = document.getElementById('chat-modal');
    this.shopModal = document.getElementById('shop-modal');
    this.settingsModal = document.getElementById('settings-modal');
    this.respawnFlash = document.getElementById('respawn-flash');
    this.dialogueBox = document.getElementById('dialogue-box');
    this.dialogueSpeaker = document.getElementById('dialogue-speaker');
    this.dialogueText = document.getElementById('dialogue-text');
    this.dialogueAvatarHeart = document.getElementById('dialogue-avatar-heart');
    this.dialogueAvatarStar = document.getElementById('dialogue-avatar-star');
    this.dialogueAvatarPurple = document.getElementById('dialogue-avatar-purple');
    this.dialogueAvatarPink = document.getElementById('dialogue-avatar-pink');
    this.dialogueAvatarAngel = document.getElementById('dialogue-avatar-angel');
    this.dialogueAvatarGiantRed = document.getElementById('dialogue-avatar-giant-red');
    this.dialogueAvatarTransparent = document.getElementById('dialogue-avatar-transparent');
    this.dialogueAvatarWhite = document.getElementById('dialogue-avatar-white');
    this.dialogueAvatarSun = document.getElementById('dialogue-avatar-sun');
    this.dialogueAvatarMoon = document.getElementById('dialogue-avatar-moon');
    this.dialogueChoices = document.getElementById('dialogue-choices');
    this.dialogueTapHint = document.getElementById('dialogue-tap-hint');
    this.btnDialogueYes = document.getElementById('btn-dialogue-yes');
    this.btnDialogueNo = document.getElementById('btn-dialogue-no');

    this.roomBadge = document.getElementById('room-badge');
    this.roomIdValue = document.getElementById('room-id-value');
    this.roomPartnerStatus = document.getElementById('room-partner-status');
    this.toastBanner = document.getElementById('toast-banner');
    this.sliderTimerEl = document.getElementById('slider-timer');
    this.sliderTimerValueEl = document.getElementById('slider-timer-value');
    this.flyHudEl = document.getElementById('fly-hud');
    this.flyDistValueEl = document.getElementById('fly-dist-value');
    this.flyJumpsValueEl = document.getElementById('fly-jumps-value');
    this.flyResultEl = document.getElementById('fly-result');
    this.flyResultBadgeEl = document.getElementById('fly-result-badge');
    this.flyResultValueEl = document.getElementById('fly-result-value');
    this.pinballHudEl = document.getElementById('pinball-hud');
    this.pinballScoreValueEl = document.getElementById('pinball-score-value');
    this.pinballComboPillEl = document.getElementById('pinball-combo-pill');
    this.pinballPhasePillEl = document.getElementById('pinball-phase-pill');
    this.pinballWeatherPillEl = document.getElementById('pinball-weather-pill');
    this.pinballEventPopEl = document.getElementById('pinball-event-pop');
    this.pinballChargeGuideEl = document.getElementById('pinball-charge-guide');
    this.pinballChargeFillEl = document.getElementById('pinball-charge-fill');
    this.btnFlipperLeft = document.getElementById('btn-flipper-left');
    this.btnFlipperRight = document.getElementById('btn-flipper-right');
    this.pinballResultEl = document.getElementById('pinball-result');
    this.pinballResultBadgeEl = document.getElementById('pinball-result-badge');
    this.pinballResultValueEl = document.getElementById('pinball-result-value');
    this.pinballResultChoicesEl = document.getElementById('pinball-result-choices');
    this.btnPinballBack = document.getElementById('btn-pinball-back');
    this.btnPinballRetry = document.getElementById('btn-pinball-retry');

    this.hideseekHudEl = document.getElementById('hideseek-hud');
    this.hideseekTimeValueEl = document.getElementById('hideseek-time-value');
    this.hideseekCountValueEl = document.getElementById('hideseek-count-value');
    this.hideseekGaugeWrapEl = document.getElementById('hideseek-gauge-wrap');
    this.hideseekGaugeFillEl = document.getElementById('hideseek-gauge-fill');
    this.hideseekResultEl = document.getElementById('hideseek-result');
    this.hideseekResultBadgeEl = document.getElementById('hideseek-result-badge');
    this.hideseekResultValueEl = document.getElementById('hideseek-result-value');
    this.btnHideSeekBack = document.getElementById('btn-hideseek-back');
    this.btnHideSeekRetry = document.getElementById('btn-hideseek-retry');
    this.hideseekTimeSelectModal = document.getElementById('hideseek-time-select-modal');
    this.btnHideSeekDay = document.getElementById('btn-hideseek-day');
    this.btnHideSeekNight = document.getElementById('btn-hideseek-night');
    this.btnHideSeekSelectCancel = document.getElementById('btn-hideseek-select-cancel');
    this.btnHideSeekQuit = document.getElementById('btn-hideseek-quit');
    this.hideseekQuitModal = document.getElementById('hideseek-quit-modal');
    this.btnHideSeekQuitConfirm = document.getElementById('btn-hideseek-quit-confirm');
    this.btnHideSeekQuitCancel = document.getElementById('btn-hideseek-quit-cancel');

    this.raceHudEl = document.getElementById('race-hud');
    this.raceRankValueEl = document.getElementById('race-rank-value');
    this.raceRankTotalEl = document.getElementById('race-rank-total');
    this.raceCenterBannerEl = document.getElementById('race-center-banner');
    this.raceCenterMainEl = document.getElementById('race-center-main');
    this.raceCenterSubEl = document.getElementById('race-center-sub');
    this.btnRaceQuit = document.getElementById('btn-race-quit');
    this.raceQuitModal = document.getElementById('race-quit-modal');
    this.btnRaceQuitConfirm = document.getElementById('btn-race-quit-confirm');
    this.btnRaceQuitCancel = document.getElementById('btn-race-quit-cancel');

    this.broomHudEl = document.getElementById('broom-hud');
    this.broomRingsValueEl = document.getElementById('broom-rings-value');
    this.broomTimerValueEl = document.getElementById('broom-timer-value');
    this.btnBroomQuit = document.getElementById('btn-broom-quit');
    this.btnBroomSpeed = document.getElementById('btn-broom-speed');
    this.broomQuitModal = document.getElementById('broom-quit-modal');
    this.btnBroomQuitConfirm = document.getElementById('btn-broom-quit-confirm');
    this.btnBroomQuitCancel = document.getElementById('btn-broom-quit-cancel');

    this.grandPrixIntroEl = document.getElementById('grandprix-intro');
    this.gpLeaderboardListEl = document.getElementById('gp-leaderboard-list');
    this.btnGrandPrixStart = document.getElementById('btn-grandprix-start');
    this.btnGrandPrixIntroBack = document.getElementById('btn-grandprix-intro-back');
    this.grandPrixHudEl = document.getElementById('grandprix-hud');
    this.grandPrixTimerValueEl = document.getElementById('grandprix-timer-value');
    this.btnGrandPrixQuit = document.getElementById('btn-grandprix-quit');
    this.grandPrixQuitModal = document.getElementById('grandprix-quit-modal');
    this.btnGrandPrixQuitConfirm = document.getElementById('btn-grandprix-quit-confirm');
    this.btnGrandPrixQuitCancel = document.getElementById('btn-grandprix-quit-cancel');
    this.grandPrixResultEl = document.getElementById('grandprix-result');
    this.grandPrixResultBadgeEl = document.getElementById('grandprix-result-badge');
    this.grandPrixResultRankEl = document.getElementById('grandprix-result-rank');
    this.grandPrixResultTimeEl = document.getElementById('grandprix-result-time');
    this.grandPrixResultBestEl = document.getElementById('grandprix-result-best');
    this.grandPrixResultListEl = document.getElementById('gp-result-list');
    this.btnGrandPrixBack = document.getElementById('btn-grandprix-back');
    this.btnGrandPrixRetry = document.getElementById('btn-grandprix-retry');
    this._lastGpResultKey = '';

    this.leftTouchZoneEl = document.getElementById('left-touch-zone');
    this.rightTouchZoneEl = document.getElementById('right-touch-zone');
    this.btnJumpEl = document.getElementById('btn-jump');
    this.skyCounterEl = document.getElementById('sky-counter');
    this.skyCountValueEl = document.getElementById('sky-count-value');
    this.btnWarpPartner = document.getElementById('btn-warp-partner');
    this.btnSunglasses = document.getElementById('btn-sunglasses');
    this.sunglassesBtnLabel = document.getElementById('sunglasses-btn-label');
    this.btnWings = document.getElementById('btn-wings');
    this.wingsBtnLabel = document.getElementById('wings-btn-label');
    this.btnChat = document.getElementById('btn-chat');
    this.btnChatClear = document.getElementById('btn-chat-clear');
    this.joystickKnob = document.getElementById('joystick-knob');

    this.shopSkyBalanceEl = document.getElementById('shop-sky-balance');
    this.shopItemWingsCard = document.getElementById('shop-item-wings');
    this.btnBuyWings = document.getElementById('btn-buy-wings');
    this.shopItemGummyCard = document.getElementById('shop-item-gummy');
    this.btnBuyGummy = document.getElementById('btn-buy-gummy');
    this.shopItemSeedCard = document.getElementById('shop-item-seed');
    this.btnBuySeed = document.getElementById('btn-buy-seed');
    this.shopItemSunglassesCard = document.getElementById('shop-item-sunglasses');
    this.btnBuySunglasses = document.getElementById('btn-buy-sunglasses');

    this.localBubble = document.getElementById('local-chat-bubble');
    this.localBubbleText = document.getElementById('local-chat-bubble-text');
    this.remoteBubble = document.getElementById('remote-chat-bubble');
    this.remoteBubbleText = document.getElementById('remote-chat-bubble-text');
    this.hideSeekMaimaiBubble = document.getElementById('hideseek-maimai-bubble');
    this.hideSeekMaimaiBubbleText = document.getElementById('hideseek-maimai-bubble-text');
    this.portalInfoBubble = document.getElementById('portal-info-bubble');
    this.portalInfoTitleEl = this.portalInfoBubble ? this.portalInfoBubble.querySelector('.portal-info-title') : null;
    this.portalInfoDescEl = this.portalInfoBubble ? this.portalInfoBubble.querySelector('.portal-info-desc') : null;

    this.inputRoomId = document.getElementById('input-room-id');
    this.joinErrorMsg = document.getElementById('join-error-msg');
    this.titleStatusMsg = document.getElementById('title-status-msg');

    this.inputChatText = document.getElementById('input-chat-text');
    this.chatCharCount = document.getElementById('chat-char-count');

    this.soundStatusEl = document.getElementById('sound-status');
    this.fullscreenStatusEl = document.getElementById('fullscreen-status');

    this.toastTimer = 0;
    this.dialogueTimer = 0;
    this.pinballEventPopTimer = 0;
    this._isDialogueClickable = false;
    this._lastRaceCenterKey = '';
    this._tmpBubblePos = new THREE.Vector3();

    this._bindEvents();
  }

  _bindEvents() {
    const game = this.game;
    const stopProp = (el) => {
      if (el) el.addEventListener('pointerdown', (e) => e.stopPropagation());
    };
    stopProp(document.getElementById('btn-settings'));
    stopProp(this.btnWarpPartner);
    stopProp(this.btnSunglasses);
    stopProp(this.btnWings);
    stopProp(this.btnChat);
    stopProp(this.btnChatClear);
    stopProp(this.roomBadge);
    stopProp(this.btnDialogueYes);
    stopProp(this.btnDialogueNo);
    if (this.btnFlipperLeft) stopProp(this.btnFlipperLeft);
    if (this.btnFlipperRight) stopProp(this.btnFlipperRight);
    if (this.btnPinballBack) stopProp(this.btnPinballBack);
    if (this.btnPinballRetry) stopProp(this.btnPinballRetry);
    if (this.btnHideSeekBack) stopProp(this.btnHideSeekBack);
    if (this.btnHideSeekRetry) stopProp(this.btnHideSeekRetry);
    if (this.btnBroomQuit) {
      stopProp(this.btnBroomQuit);
      this.btnBroomQuit.addEventListener('click', (e) => {
        e.currentTarget.blur();
        if (!game.isPlaying || game.isPaused || game.currentArea !== 'mini_magicBroom' || game.isAreaTransitioning) return;
        game.sound.playClick();
        game.isPaused = true;
        game.controls.reset();
        if (this.broomQuitModal) this.broomQuitModal.classList.remove('hidden');
      });
    }
    if (this.btnBroomQuitConfirm) {
      this.btnBroomQuitConfirm.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        if (this.broomQuitModal) this.broomQuitModal.classList.add('hidden');
        game.quitMagicBroom();
      });
    }
    if (this.btnBroomQuitCancel) {
      this.btnBroomQuitCancel.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        if (this.broomQuitModal) this.broomQuitModal.classList.add('hidden');
        game.isPaused = false;
      });
    }

    if (this.btnBroomSpeed) {
      stopProp(this.btnBroomSpeed);
      this.btnBroomSpeed.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        try {
          this.btnBroomSpeed.setPointerCapture(e.pointerId);
        } catch (err) {}
        this.btnBroomSpeed.classList.add('pressed');
        game.controls.jumpRequested = true;
        game.controls.jumpKeyHeld = true;
      });
      const releaseSpeed = (e) => {
        this.btnBroomSpeed.classList.remove('pressed');
        game.controls.jumpKeyHeld = false;
        game.controls.jumpReleased = true;
      };
      this.btnBroomSpeed.addEventListener('pointerup', releaseSpeed);
      this.btnBroomSpeed.addEventListener('pointercancel', releaseSpeed);
    }

    if (this.btnGrandPrixQuit) {
      stopProp(this.btnGrandPrixQuit);
      this.btnGrandPrixQuit.addEventListener('click', (e) => {
        e.currentTarget.blur();
        if (!game.isPlaying || game.isPaused || game.currentArea !== 'mini_magicalGrandPrix' || game.isAreaTransitioning) return;
        if (!game.miniMagicalGrandPrix || game.miniMagicalGrandPrix.runState !== 'racing') return;
        game.sound.playClick();
        game.isPaused = true;
        game.controls.reset();
        if (this.grandPrixQuitModal) this.grandPrixQuitModal.classList.remove('hidden');
      });
    }
    if (this.btnGrandPrixQuitConfirm) {
      this.btnGrandPrixQuitConfirm.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        if (this.grandPrixQuitModal) this.grandPrixQuitModal.classList.add('hidden');
        game.quitMagicalGrandPrix();
      });
    }
    if (this.btnGrandPrixQuitCancel) {
      this.btnGrandPrixQuitCancel.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        if (this.grandPrixQuitModal) this.grandPrixQuitModal.classList.add('hidden');
        game.isPaused = false;
      });
    }
    if (this.btnGrandPrixStart) {
      stopProp(this.btnGrandPrixStart);
      this.btnGrandPrixStart.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        game.startMagicalGrandPrixRace();
      });
    }
    if (this.btnGrandPrixIntroBack) {
      stopProp(this.btnGrandPrixIntroBack);
      this.btnGrandPrixIntroBack.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        this.hideGrandPrixIntro();
        game.returnToCastleFromGrandPrix();
      });
    }
    if (this.btnGrandPrixBack) {
      stopProp(this.btnGrandPrixBack);
      this.btnGrandPrixBack.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        game.returnToCastleFromGrandPrix();
      });
    }
    if (this.btnGrandPrixRetry) {
      stopProp(this.btnGrandPrixRetry);
      this.btnGrandPrixRetry.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        game.retryMagicalGrandPrix();
      });
    }

    if (this.btnHideSeekQuit) {
      stopProp(this.btnHideSeekQuit);
      this.btnHideSeekQuit.addEventListener('click', (e) => {
        e.currentTarget.blur();
        if (!game.isPlaying || game.isPaused || game.currentArea !== 'mini_hideSeek' || game.isAreaTransitioning) return;
        if (!game.miniHideSeek || game.miniHideSeek.runState !== 'playing') return;
        game.sound.playClick();
        game.isPaused = true;
        game.controls.reset();
        if (this.hideseekQuitModal) this.hideseekQuitModal.classList.remove('hidden');
      });
    }
    if (this.btnHideSeekQuitConfirm) {
      this.btnHideSeekQuitConfirm.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        if (this.hideseekQuitModal) this.hideseekQuitModal.classList.add('hidden');
        game.quitHideSeek();
      });
    }
    if (this.btnHideSeekQuitCancel) {
      this.btnHideSeekQuitCancel.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        if (this.hideseekQuitModal) this.hideseekQuitModal.classList.add('hidden');
        game.isPaused = false;
      });
    }
    if (this.btnRaceQuit) {
      stopProp(this.btnRaceQuit);
      this.btnRaceQuit.addEventListener('click', (e) => {
        e.currentTarget.blur();
        if (!game.isPlaying || game.isPaused || game.currentArea !== 'mini_giantRace' || game.isAreaTransitioning) return;
        game.sound.playClick();
        game.isPaused = true;
        game.controls.reset();
        if (this.raceQuitModal) this.raceQuitModal.classList.remove('hidden');
      });
    }
    if (this.btnRaceQuitConfirm) {
      this.btnRaceQuitConfirm.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        if (this.raceQuitModal) this.raceQuitModal.classList.add('hidden');
        game.quitGiantRace();
      });
    }
    if (this.btnRaceQuitCancel) {
      this.btnRaceQuitCancel.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        if (this.raceQuitModal) this.raceQuitModal.classList.add('hidden');
        game.isPaused = false;
      });
    }

    this.hud.addEventListener(
      'pointerdown',
      (e) => {
        if (!this._isDialogueClickable) return;
        if (e.target && e.target.closest && e.target.closest('button')) return;
        e.preventDefault();
        e.stopPropagation();
        if (game.onDialogueTap) {
          game.onDialogueTap();
        }
      },
      { capture: true }
    );

    this._flipperResetters = [];
    const bindFlipperBtn = (btn, side) => {
      if (!btn) return;
      const activePids = new Set();

      const resetState = () => {
        activePids.clear();
        btn.classList.remove('pressed');
        if (game.miniPinball) game.miniPinball.setFlipperInput(side, false);
      };
      this._flipperResetters.push(resetState);

      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        activePids.add(e.pointerId);
        try {
          btn.setPointerCapture(e.pointerId);
        } catch (err) {}
        btn.classList.add('pressed');
        if (game.miniPinball) game.miniPinball.setFlipperInput(side, true);
      });

      const release = (e) => {
        if (e && typeof e.pointerId === 'number') {
          if (!activePids.has(e.pointerId)) return;
          activePids.delete(e.pointerId);
        } else {
          activePids.clear();
        }
        if (activePids.size === 0) {
          btn.classList.remove('pressed');
          if (game.miniPinball) game.miniPinball.setFlipperInput(side, false);
        }
      };

      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      window.addEventListener('pointerup', release);
      window.addEventListener('pointercancel', release);
    };
    bindFlipperBtn(this.btnFlipperLeft, 'left');
    bindFlipperBtn(this.btnFlipperRight, 'right');
    window.addEventListener('blur', () => {
      for (const fn of this._flipperResetters) fn();
    });

    if (this.btnPinballBack) {
      this.btnPinballBack.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        game.returnToCastleFromPinball();
      });
    }
    if (this.btnPinballRetry) {
      this.btnPinballRetry.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        game.retryPinball();
      });
    }
    if (this.btnHideSeekBack) {
      this.btnHideSeekBack.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        game.returnToCastleFromHideSeek();
      });
    }
    if (this.btnHideSeekRetry) {
      this.btnHideSeekRetry.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        game.retryHideSeek();
      });
    }
    if (this.btnHideSeekDay) {
      this.btnHideSeekDay.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        game.startHideSeekWithTime('day');
      });
    }
    if (this.btnHideSeekNight) {
      this.btnHideSeekNight.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        game.startHideSeekWithTime('night');
      });
    }
    if (this.btnHideSeekSelectCancel) {
      this.btnHideSeekSelectCancel.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.sound.playClick();
        game.cancelHideSeekTimeSelect();
      });
    }

    this.btnDialogueYes.addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (!game.isPlaying) return;
      if (game.isShopAsking) {
        game.sound.playClick();
        game.openShopFromDialogue();
        return;
      }
      if (game.isPinkAsking) {
        game.sound.playClick();
        game.startBeanstalkCutscene();
        return;
      }
      if (game.isRainCloudAsking) {
        game.sound.playClick();
        game.acceptRainLand();
        return;
      }
      if (game.isRainExitAsking) {
        game.sound.playClick();
        game.acceptRainLandExit();
        return;
      }
      if (game.isWhiteMagicAsking) {
        game.sound.playClick();
        game.acceptWhiteBroom();
        return;
      }
      if (game.isGiantRedAsking && game.giantRedTalkPhase === 2) {
        game.sound.playClick();
        game.acceptGiantRace();
        return;
      }
      if (game.isSunMoonAsking) {
        game.sound.playClick();
        game.acceptSunMoonSwap();
        return;
      }
      if (!game.isStarAsking) return;
      game.sound.playStarGreet();
      game.acceptStarTag();
    });

    this.btnDialogueNo.addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (!game.isPlaying) return;
      if (game.isShopAsking) {
        game.sound.playClick();
        game.isShopAsking = false;
        this.hideDialogue();
        return;
      }
      if (game.isPinkAsking) {
        game.sound.playClick();
        game.isPinkAsking = false;
        this.hideDialogue();
        return;
      }
      if (game.isRainCloudAsking) {
        game.sound.playClick();
        game.declineRainLand();
        return;
      }
      if (game.isRainExitAsking) {
        game.sound.playClick();
        game.declineRainLandExit();
        return;
      }
      if (game.isWhiteMagicAsking) {
        game.sound.playClick();
        game.declineWhiteBroom();
        return;
      }
      if (game.isGiantRedAsking && game.giantRedTalkPhase === 2) {
        game.sound.playClick();
        game.declineGiantRace();
        return;
      }
      if (game.isSunMoonAsking) {
        game.sound.playClick();
        game.declineSunMoonSwap();
        return;
      }
      if (!game.isStarAsking) return;
      game.sound.playClick();
      game.isStarAsking = false;
      game.world.starBuddy.cancelAsking();
      this.hideDialogue();
    });

    document.getElementById('btn-start').addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.sound.playClick();
      game.sound.startBgm();
      game.network.disconnect();
      game.startGame('solo');
    });

    document.getElementById('btn-host-room').addEventListener('click', async (e) => {
      e.currentTarget.blur();
      game.sound.playClick();
      game.sound.startBgm();
      this.setTitleStatus('ルームを作成中…');
      try {
        const roomId = await game.network.hostRoom();
        this.setTitleStatus('');
        game.startGame('host', roomId);
      } catch (err) {
        this.setTitleStatus(err.message || 'ルームの作成に失敗しました');
      }
    });

    document.getElementById('btn-open-join').addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.sound.playClick();
      this.joinErrorMsg.classList.add('hidden');
      this.inputRoomId.value = '';
      this.joinModal.classList.remove('hidden');
      setTimeout(() => this.inputRoomId.focus(), 100);
    });

    document.getElementById('btn-join-cancel').addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.sound.playClick();
      this.joinModal.classList.add('hidden');
    });

    document.getElementById('btn-join-confirm').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.blur();
      game.sound.playClick();
      game.sound.startBgm();
      btn.disabled = true;
      this.joinErrorMsg.textContent = 'せつぞく中…';
      this.joinErrorMsg.classList.remove('hidden');

      try {
        const roomId = await game.network.joinRoom(this.inputRoomId.value);
        this.joinModal.classList.add('hidden');
        this.joinErrorMsg.classList.add('hidden');
        game.startGame('guest', roomId);
      } catch (err) {
        this.joinErrorMsg.textContent = err.message || '接続に失敗しました';
        this.joinErrorMsg.classList.remove('hidden');
      } finally {
        btn.disabled = false;
      }
    });

    document.getElementById('btn-copy-room').addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.sound.playClick();
      const id = this.roomIdValue.textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(id).then(() => {
          this.showToast(`ID「${id}」をコピーしました`, 2.2);
        }).catch(() => {
          this.showToast(`ID: ${id}`, 2.2);
        });
      } else {
        this.showToast(`ID: ${id}`, 2.2);
      }
    });

    this.btnWarpPartner.addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (!game.isPlaying || game.isPaused || !game.remotePlayer || game.isAreaTransitioning) return;
      game.sound.playRespawn();
      game.sendSe('respawn');
      game.warpToPartner();
    });

    if (this.btnSunglasses) {
      this.btnSunglasses.addEventListener('click', (e) => {
        e.currentTarget.blur();
        if (!game.isPlaying || game.isPaused || game.isAreaTransitioning) return;
        game.toggleSunglassesEquipped();
      });
    }

    this.btnWings.addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (!game.isPlaying || game.isPaused || game.isAreaTransitioning) return;
      game.toggleWingsEquipped();
    });

    this.btnBuyWings.addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.buyAngelWings();
    });

    if (this.btnBuyGummy) {
      this.btnBuyGummy.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.buySuperballGummy();
      });
    }

    if (this.btnBuySeed) {
      this.btnBuySeed.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.buyMagicSeed();
      });
    }

    if (this.btnBuySunglasses) {
      this.btnBuySunglasses.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.buyTransparentSunglasses();
      });
    }

    document.getElementById('btn-close-shop').addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.sound.playClick();
      this.closeShopModal();
    });

    this.btnChat.addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (!game.isPlaying || game.isPaused) return;
      game.sound.playClick();
      game.isPaused = true;
      game.controls.reset();
      this.inputChatText.value = '';
      this._updateChatCounter();
      this.chatModal.classList.remove('hidden');
      setTimeout(() => this.inputChatText.focus(), 80);
    });

    this.btnChatClear.addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (!game.isPlaying || game.isPaused) return;
      game.sound.playClick();
      game.player.setChatText('');
      this.btnChatClear.classList.add('hidden');
      game.sendStatePacket();
      this.updateChatBubbles();
    });

    this.inputChatText.addEventListener('input', () => {
      const chars = [...this.inputChatText.value];
      if (chars.length > 20) {
        this.inputChatText.value = chars.slice(0, 20).join('');
      }
      this._updateChatCounter();
    });

    this.inputChatText.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        this._submitChat();
      }
    });

    document.getElementById('btn-chat-send').addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.sound.playClick();
      this._submitChat();
    });

    document.getElementById('btn-chat-cancel').addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.sound.playClick();
      this._closeChatModal();
    });

    const settingsMainView = document.getElementById('settings-main-view');
    const settingsMinigameView = document.getElementById('settings-minigame-view');
    const minigameRecordList = document.getElementById('minigame-record-list');
    let minigameClearArmedId = null;
    let minigameClearTimer = null;

    const minigameRecordDefs = [
      {
        id: 'skySlider',
        name: 'スカイスライダー',
        hasRecord: () => game._ensureMiniSkySlider().bestTimes.length > 0,
        clear: () => game._ensureMiniSkySlider().clearBestTimes()
      },
      {
        id: 'flyContest',
        name: 'フライコンテスト',
        hasRecord: () => game._ensureMiniFlyContest().bestDistances.length > 0,
        clear: () => game._ensureMiniFlyContest().clearBestDistances()
      },
      {
        id: 'pinball',
        name: 'ピンボールパニック',
        hasRecord: () => game._ensureMiniPinball().bestScores.length > 0,
        clear: () => game._ensureMiniPinball().clearBestScores()
      },
      {
        id: 'hideSeek',
        name: 'とうめいかくれんぼ',
        hasRecord: () => game._ensureMiniHideSeek().bestCounts.length > 0,
        clear: () => game._ensureMiniHideSeek().clearBestCounts()
      },
      {
        id: 'grandPrix',
        name: 'マジカル フライ グランプリ',
        hasRecord: () => game._ensureMiniMagicalGrandPrix().hasRecord(),
        clear: () => game._ensureMiniMagicalGrandPrix().clearRecord()
      }
    ];

    const resetMinigameRecordState = () => {
      minigameClearArmedId = null;
      if (minigameClearTimer) {
        clearTimeout(minigameClearTimer);
        minigameClearTimer = null;
      }
    };

    const renderMinigameRecordList = () => {
      if (!minigameRecordList) return;
      minigameRecordList.innerHTML = '';

      for (const def of minigameRecordDefs) {
        const btn = document.createElement('button');
        btn.className = 'btn-setting-item';

        const left = document.createElement('span');
        left.className = 'setting-left';
        const label = document.createElement('span');
        label.className = 'setting-label';
        const isArmed = minigameClearArmedId === def.id;
        label.textContent = isArmed ? `${def.name}をほんとうにけす？` : def.name;
        left.appendChild(label);

        const badge = document.createElement('span');
        badge.className = 'setting-badge';
        const hasRec = def.hasRecord();
        if (isArmed) {
          badge.textContent = 'もう1回';
          badge.classList.add('on');
        } else if (hasRec) {
          badge.textContent = 'RESET';
        } else {
          badge.textContent = 'きろくなし';
          btn.disabled = true;
          btn.style.opacity = '0.55';
        }

        btn.appendChild(left);
        btn.appendChild(badge);

        btn.addEventListener('click', (e) => {
          e.currentTarget.blur();
          game.sound.playClick();
          if (!def.hasRecord()) return;

          if (minigameClearArmedId !== def.id) {
            resetMinigameRecordState();
            minigameClearArmedId = def.id;
            minigameClearTimer = setTimeout(() => {
              resetMinigameRecordState();
              renderMinigameRecordList();
            }, 3500);
            renderMinigameRecordList();
            return;
          }

          def.clear();
          resetMinigameRecordState();
          renderMinigameRecordList();
          this.showToast(`${def.name}のきろくをけしました`, 2.8);
        });

        minigameRecordList.appendChild(btn);
      }
    };

    const showSettingsMainView = () => {
      resetMinigameRecordState();
      if (settingsMainView) settingsMainView.classList.remove('hidden');
      if (settingsMinigameView) settingsMinigameView.classList.add('hidden');
    };

    const btnClearSky = document.getElementById('btn-clear-sky');
    const clearSkyLabel = document.getElementById('clear-sky-label');
    const clearSkyBadge = document.getElementById('clear-sky-badge');
    let clearSkyConfirmTimer = null;
    let clearSkyConfirmArmed = false;

    const resetClearSkyButtonState = () => {
      clearSkyConfirmArmed = false;
      if (clearSkyConfirmTimer) {
        clearTimeout(clearSkyConfirmTimer);
        clearSkyConfirmTimer = null;
      }
      clearSkyLabel.textContent = 'もってるスカイのきろくをけす';
      clearSkyBadge.textContent = 'RESET';
      clearSkyBadge.classList.remove('on');
    };

    document.getElementById('btn-settings').addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.sound.playClick();
      game.isPaused = true;
      showSettingsMainView();
      resetClearSkyButtonState();
      this.settingsModal.classList.remove('hidden');
    });

    document.getElementById('btn-close-settings').addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.sound.playClick();
      game.isPaused = false;
      showSettingsMainView();
      resetClearSkyButtonState();
      this.settingsModal.classList.add('hidden');
    });

    document.getElementById('btn-open-minigame-records').addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.sound.playClick();
      resetClearSkyButtonState();
      resetMinigameRecordState();
      renderMinigameRecordList();
      if (settingsMainView) settingsMainView.classList.add('hidden');
      if (settingsMinigameView) settingsMinigameView.classList.remove('hidden');
    });

    document.getElementById('btn-back-settings-main').addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.sound.playClick();
      showSettingsMainView();
    });

    document.getElementById('btn-toggle-sound').addEventListener('click', (e) => {
      e.currentTarget.blur();
      const next = !game.sound.enabled;
      game.sound.setEnabled(next);
      if (next) game.sound.playClick();
      this.soundStatusEl.textContent = next ? 'ON' : 'OFF';
      this.soundStatusEl.classList.toggle('on', next);
    });

    document.getElementById('btn-toggle-fullscreen').addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.sound.playClick();
      this._toggleFullscreen();
    });

    btnClearSky.addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.sound.playClick();
      if (!clearSkyConfirmArmed) {
        clearSkyConfirmArmed = true;
        clearSkyLabel.textContent = 'ほんとうにけす？';
        clearSkyBadge.textContent = 'もう1回';
        clearSkyBadge.classList.add('on');
        clearSkyConfirmTimer = setTimeout(resetClearSkyButtonState, 3500);
        return;
      }
      game.resetSkyAndItems();
      resetClearSkyButtonState();
      game.isPaused = false;
      this.settingsModal.classList.add('hidden');
      this.showToast('もってるスカイとアイテムのきろくをけしました', 3.0);
    });

    document.getElementById('btn-back-title').addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.sound.playClick();
      game.backToTitle();
    });

    document.addEventListener('fullscreenchange', () => this._syncFullscreenUI());
    document.addEventListener('webkitfullscreenchange', () => this._syncFullscreenUI());
  }

  _updateChatCounter() {
    const len = [...this.inputChatText.value].length;
    this.chatCharCount.textContent = `${len} / 20`;
  }

  _submitChat() {
    const trimmed = this.inputChatText.value.trim();
    if (!trimmed) {
      this._closeChatModal();
      return;
    }
    this.game.player.setChatText(trimmed);
    this.btnChatClear.classList.remove('hidden');
    this.game.sendStatePacket();
    this._closeChatModal();
    this.updateChatBubbles();
  }

  _closeChatModal() {
    this.inputChatText.blur();
    this.chatModal.classList.add('hidden');
    this.game.isPaused = false;
  }

  openShopModal() {
    this.game.isPaused = true;
    this.game.controls.reset();
    this.refreshShopUI();
    this.shopModal.classList.remove('hidden');
  }

  closeShopModal() {
    this.shopModal.classList.add('hidden');
    this.game.isPaused = false;
    this.hideDialogue();
  }

  refreshShopUI() {
    const game = this.game;
    const owned = !!game.ownedItems.angel_wings;
    const gummyOwned = !!game.ownedItems.superball_gummy;
    const seedOwned = !!game.ownedItems.magic_seed;
    const sunglassesOwned = !!game.ownedItems.transparent_sunglasses;
    if (this.shopSkyBalanceEl) {
      this.shopSkyBalanceEl.textContent = String(game.skyCount);
    }
    if (this.shopItemWingsCard) {
      this.shopItemWingsCard.classList.toggle('owned', owned);
    }
    if (this.btnBuyWings) {
      this.btnBuyWings.disabled = owned;
      const span = this.btnBuyWings.querySelector('span');
      if (span) {
        span.textContent = owned ? 'かったよ' : '100 スカイ';
      }
    }
    if (this.shopItemGummyCard) {
      this.shopItemGummyCard.classList.toggle('owned', gummyOwned);
    }
    if (this.btnBuyGummy) {
      this.btnBuyGummy.disabled = gummyOwned;
      const span = this.btnBuyGummy.querySelector('span');
      if (span) {
        span.textContent = gummyOwned ? 'かったよ' : '150 スカイ';
      }
    }
    if (this.shopItemSeedCard) {
      this.shopItemSeedCard.classList.toggle('owned', seedOwned);
    }
    if (this.btnBuySeed) {
      this.btnBuySeed.disabled = seedOwned;
      const span = this.btnBuySeed.querySelector('span');
      if (span) {
        span.textContent = seedOwned ? 'かったよ' : '200 スカイ';
      }
    }
    if (this.shopItemSunglassesCard) {
      this.shopItemSunglassesCard.classList.toggle('owned', sunglassesOwned);
    }
    if (this.btnBuySunglasses) {
      this.btnBuySunglasses.disabled = sunglassesOwned;
      const span = this.btnBuySunglasses.querySelector('span');
      if (span) {
        span.textContent = sunglassesOwned ? 'かったよ' : '250 スカイ';
      }
    }
  }

  updateWingsButton(visible, equipped) {
    if (!this.btnWings) return;
    this.btnWings.classList.toggle('hidden', !visible);
    this.btnWings.classList.toggle('equipped', !!equipped);
    if (this.wingsBtnLabel) {
      this.wingsBtnLabel.textContent = equipped ? 'はずす' : 'とぶ';
    }
  }

  updateSunglassesButton(visible, equipped, hasWingsVisible) {
    if (!this.btnSunglasses) return;
    this.btnSunglasses.classList.toggle('hidden', !visible);
    this.btnSunglasses.classList.toggle('equipped', !!equipped);
    this.btnSunglasses.classList.toggle('solo-pos', !hasWingsVisible);
    if (this.sunglassesBtnLabel) {
      this.sunglassesBtnLabel.textContent = equipped ? 'はずす' : 'かける';
    }
  }

  setSunglassesOverlay(active) {
    if (this.sunglassesOverlay) {
      this.sunglassesOverlay.classList.toggle('hidden', !active);
    }
  }

  _toggleFullscreen() {
    const docEl = document.documentElement;
    const isFull = !!(document.fullscreenElement || document.webkitFullscreenElement);

    if (!isFull && !document.body.classList.contains('pseudo-fullscreen')) {
      const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
      if (req) {
        req.call(docEl).catch(() => {
          document.body.classList.add('pseudo-fullscreen');
          this._syncFullscreenUI();
        });
      } else {
        document.body.classList.add('pseudo-fullscreen');
      }
    } else {
      if (isFull) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) exit.call(document);
      }
      document.body.classList.remove('pseudo-fullscreen');
    }
    this._syncFullscreenUI();
  }

  _syncFullscreenUI() {
    const isFull = !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.body.classList.contains('pseudo-fullscreen')
    );
    this.fullscreenStatusEl.textContent = isFull ? 'ON' : 'OFF';
    this.fullscreenStatusEl.classList.toggle('on', isFull);
    this.game.onResize();
  }

  updateSkyCount(count, animate = false) {
    if (!this.skyCountValueEl) return;
    this.skyCountValueEl.textContent = String(count);
    if (animate && this.skyCounterEl) {
      this.skyCounterEl.classList.remove('pop');
      void this.skyCounterEl.offsetWidth;
      this.skyCounterEl.classList.add('pop');
    }
  }

  setTitleStatus(msg) {
    if (!msg) {
      this.titleStatusMsg.classList.add('hidden');
      this.titleStatusMsg.textContent = '';
    } else {
      this.titleStatusMsg.textContent = msg;
      this.titleStatusMsg.classList.remove('hidden');
    }
  }

  showToast(msg, duration = 2.6) {
    this.toastBanner.textContent = msg;
    this.toastBanner.classList.remove('hidden');
    this.toastTimer = duration;
  }

  showDialogue(message, duration = 4.5, speaker = 'heart', showChoices = false, yesText = 'うん', noText = 'またこんど', clickable = false) {
    const isStar = speaker === 'star';
    const isPurple = speaker === 'purple';
    const isPink = speaker === 'pink';
    const isAngel = speaker === 'angel';
    const isGiantRed = speaker === 'giant_red';
    const isTransparent = speaker === 'transparent';
    const isWhite = speaker === 'white';
    const isSun = speaker === 'sun';
    const isMoon = speaker === 'moon';
    const isNarration = speaker === 'narration';
    this.dialogueBox.classList.toggle('star', isStar);
    this.dialogueBox.classList.toggle('purple', isPurple);
    this.dialogueBox.classList.toggle('pink', isPink);
    this.dialogueBox.classList.toggle('angel', isAngel);
    this.dialogueBox.classList.toggle('giantRed', isGiantRed);
    this.dialogueBox.classList.toggle('transparent', isTransparent);
    this.dialogueBox.classList.toggle('white', isWhite);
    this.dialogueBox.classList.toggle('sun', isSun);
    this.dialogueBox.classList.toggle('moon', isMoon);
    this.dialogueBox.classList.toggle('narration', isNarration);
    this.dialogueBox.classList.toggle('clickable', !!clickable);
    this._isDialogueClickable = !!clickable;

    const avatarWrap = this.dialogueBox.querySelector('.dialogue-avatar');
    if (avatarWrap) {
      avatarWrap.classList.toggle('hidden', isNarration);
    }
    this.dialogueSpeaker.classList.toggle('hidden', isNarration);

    this.dialogueSpeaker.textContent = isStar
      ? 'スターくん'
      : (isPurple
          ? 'むらさきまいまい'
          : (isPink
              ? 'ピンクまいまい'
              : (isAngel
                  ? 'おみせの天使'
                  : (isGiantRed
                      ? 'デカあかまいまい'
                      : (isTransparent
                          ? 'とうめいまいまい'
                          : (isWhite
                              ? 'しろまいまい'
                              : (isSun
                                  ? 'たいよう'
                                  : (isMoon ? '月' : 'ハートちゃん'))))))));

    this.dialogueAvatarHeart.classList.toggle('hidden', isStar || isPurple || isPink || isAngel || isGiantRed || isTransparent || isWhite || isSun || isMoon || isNarration);
    this.dialogueAvatarStar.classList.toggle('hidden', !isStar);
    this.dialogueAvatarPurple.classList.toggle('hidden', !isPurple);
    this.dialogueAvatarPink.classList.toggle('hidden', !isPink);
    this.dialogueAvatarAngel.classList.toggle('hidden', !isAngel);
    if (this.dialogueAvatarGiantRed) {
      this.dialogueAvatarGiantRed.classList.toggle('hidden', !isGiantRed);
    }
    if (this.dialogueAvatarTransparent) {
      this.dialogueAvatarTransparent.classList.toggle('hidden', !isTransparent);
    }
    if (this.dialogueAvatarWhite) {
      this.dialogueAvatarWhite.classList.toggle('hidden', !isWhite);
    }
    if (this.dialogueAvatarSun) {
      this.dialogueAvatarSun.classList.toggle('hidden', !isSun);
    }
    if (this.dialogueAvatarMoon) {
      this.dialogueAvatarMoon.classList.toggle('hidden', !isMoon);
    }

    this.dialogueText.textContent = '';
    if (typeof message === 'string' && message.includes('[[')) {
      const parts = message.split(/(\[\[[^\]]+\]\])/g);
      for (const part of parts) {
        if (part.startsWith('[[') && part.endsWith(']]')) {
          const inner = part.slice(2, -2);
          const span = document.createElement('span');
          if (inner.startsWith('red:')) {
            span.className = 'dialogue-keyword-red';
            span.textContent = inner.slice(4);
          } else {
            span.className = 'dialogue-keyword-green';
            span.textContent = inner;
          }
          this.dialogueText.appendChild(span);
        } else if (part) {
          this.dialogueText.appendChild(document.createTextNode(part));
        }
      }
    } else {
      this.dialogueText.textContent = message;
    }

    this.btnDialogueYes.textContent = yesText;
    this.btnDialogueNo.textContent = noText;
    this.dialogueChoices.classList.toggle('hidden', !showChoices);
    if (this.dialogueTapHint) {
      this.dialogueTapHint.classList.toggle('hidden', !clickable);
    }
    this.dialogueBox.classList.remove('hidden');
    this.dialogueTimer = duration;
  }

  hideDialogue() {
    this._isDialogueClickable = false;
    this.dialogueBox.classList.remove('clickable');
    this.dialogueBox.classList.remove('narration');
    if (this.dialogueTapHint) {
      this.dialogueTapHint.classList.add('hidden');
    }
    this.dialogueChoices.classList.add('hidden');
    this.dialogueBox.classList.add('hidden');
    this.dialogueTimer = 0;
  }

  setCutsceneMode(active) {
    if (active) {
      this.hideDialogue();
      this.hud.classList.add('hidden');
    } else {
      this.hud.classList.remove('hidden');
    }
  }

  setRespawnFlash(active) {
    this.respawnFlash.classList.toggle('active', active);
  }

  setPartnerStatus(text, isOnline) {
    this.roomPartnerStatus.textContent = text;
    this.roomPartnerStatus.classList.toggle('online', !!isOnline);
  }

  updateWarpPartnerVisibility(canWarp) {
    this.btnWarpPartner.classList.toggle('hidden', !canWarp);
  }

  showSliderTimer(text, finished = false) {
    this.sliderTimerEl.classList.remove('hidden');
    this.sliderTimerEl.classList.toggle('finished', !!finished);
    this.sliderTimerValueEl.textContent = text;
  }

  updateSliderTimerValue(text, finished = null) {
    this.sliderTimerValueEl.textContent = text;
    if (finished !== null) {
      this.sliderTimerEl.classList.toggle('finished', !!finished);
    }
  }

  hideSliderTimer() {
    this.sliderTimerEl.classList.add('hidden');
    this.sliderTimerEl.classList.remove('finished');
  }

  showFlyHud(distText, jumpsLeft, maxJumps) {
    this.flyHudEl.classList.remove('hidden');
    this.flyDistValueEl.textContent = distText;
    this.flyJumpsValueEl.textContent = `${jumpsLeft} / ${maxJumps}`;
  }

  updateFlyHud(distText, jumpsLeft, maxJumps) {
    this.flyDistValueEl.textContent = distText;
    this.flyJumpsValueEl.textContent = `${jumpsLeft} / ${maxJumps}`;
  }

  hideFlyHud() {
    this.flyHudEl.classList.add('hidden');
  }

  showFlyResult(distText, isNewRecord) {
    this.flyResultEl.classList.remove('hidden');
    this.flyResultValueEl.textContent = distText;
    this.flyResultBadgeEl.classList.toggle('hidden', !isNewRecord);
  }

  hideFlyResult() {
    this.flyResultEl.classList.add('hidden');
    this.flyResultBadgeEl.classList.add('hidden');
  }

  updateRaceHud(rank, total = 6) {
    if (!this.raceHudEl || !this.raceRankValueEl) return;
    this.raceHudEl.classList.remove('hidden');
    this.raceRankValueEl.textContent = `${rank}位`;
    if (this.raceRankTotalEl) {
      this.raceRankTotalEl.textContent = `/ ${total}位`;
    }
    this.raceRankValueEl.classList.remove('rank-1', 'rank-2', 'rank-3');
    if (rank === 1) this.raceRankValueEl.classList.add('rank-1');
    else if (rank === 2) this.raceRankValueEl.classList.add('rank-2');
    else if (rank === 3) this.raceRankValueEl.classList.add('rank-3');
  }

  updateGrandPrixUI(passedRings, totalRings, elapsedTimeText, rank, showSpeedBtn = true, showQuitBtn = true) {
    if (this.grandPrixHudEl) this.grandPrixHudEl.classList.remove('hidden');
    if (this.grandPrixTimerValueEl) this.grandPrixTimerValueEl.textContent = elapsedTimeText;
    if (this.btnGrandPrixQuit) this.btnGrandPrixQuit.classList.toggle('hidden', !showQuitBtn);
    if (this.btnBroomSpeed) this.btnBroomSpeed.classList.toggle('hidden', !showSpeedBtn);
    if (this.leftTouchZoneEl) this.leftTouchZoneEl.classList.remove('hidden');
    if (this.rightTouchZoneEl) this.rightTouchZoneEl.classList.remove('hidden');
    if (this.btnJumpEl) this.btnJumpEl.classList.add('hidden');
    if (this.btnWings) this.btnWings.classList.add('hidden');
    if (this.btnSunglasses) this.btnSunglasses.classList.add('hidden');
    if (this.btnChat) this.btnChat.classList.add('hidden');
    if (this.btnChatClear) this.btnChatClear.classList.add('hidden');
    this.updateRaceHud(rank, 8);
  }

  _getGrandPrixRacerSvg(id) {
    switch (id) {
      case 'white':
        return '<svg viewBox="0 0 48 48"><circle cx="24" cy="31" r="13.5" fill="#ffffff" stroke="#1d222b" stroke-width="2.6"/><path d="M12.5 34A13.5 13.5 0 0 0 35.5 34A14 14 0 0 1 12.5 34Z" fill="#dcdfe8"/><path d="M14.5 28.5Q17.5 24.8 21 27.5Q17.8 27.2 14.5 28.5Z" fill="#6b728e" stroke="#1d222b" stroke-width="1.6" stroke-linejoin="round"/><path d="M33.5 28.5Q30.5 24.8 27 27.5Q30.2 27.2 33.5 28.5Z" fill="#6b728e" stroke="#1d222b" stroke-width="1.6" stroke-linejoin="round"/><path d="M24 32.5C21.5 30.5 17 31.8 15 35.2C13.5 37.6 11.2 37.2 10.5 35.4C10.5 38.6 13.5 41.2 17.5 40.6C20.5 40.2 22.5 37.5 24 37.5C25.5 37.5 27.5 40.2 30.5 40.6C34.5 41.2 37.5 38.6 37.5 35.4C36.8 37.2 34.5 37.6 33 35.2C31 31.8 26.5 30.5 24 32.5Z" fill="#6b728e" stroke="#1d222b" stroke-width="2.2" stroke-linejoin="round"/><ellipse cx="24" cy="21" rx="19" ry="4.5" fill="#359c5b" stroke="#1d222b" stroke-width="2.4"/><path d="M14.5 20L21 5.5L24.5 6.8L33.5 20Z" fill="#359c5b" stroke="#1d222b" stroke-width="2.4" stroke-linejoin="round"/><path d="M15.8 17.5Q24 19.6 32.2 17.5L33.5 20Q24 21.8 14.5 20Z" fill="#246e3f"/><polygon points="15.5,3 17,6.2 20.5,6.6 17.8,8.8 18.6,12.2 15.5,10.3 12.4,12.2 13.2,8.8 10.5,6.6 14,6.2" fill="#ffcf40" stroke="#1d222b" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      case 'star':
        return '<svg viewBox="0 0 48 48"><path d="M24 4L29.6 15.8L42.6 17.5L33 26.5L35.5 39.4L24 33L12.5 39.4L15 26.5L5.4 17.5L18.4 15.8Z" fill="#ffd43b" stroke="#5c3306" stroke-width="3" stroke-linejoin="round"/><circle cx="20.5" cy="22" r="2.2" fill="#3b1e04"/><circle cx="29.5" cy="22" r="2.2" fill="#3b1e04"/><path d="M21.5 26.5Q25 30.5 28.5 26.5" fill="none" stroke="#3b1e04" stroke-width="2" stroke-linecap="round"/></svg>';
      case 'angel':
        return '<svg viewBox="0 0 48 48"><ellipse cx="24" cy="7" rx="10" ry="3.2" fill="none" stroke="#ffd633" stroke-width="3"/><circle cx="24" cy="26" r="15" fill="#ffd04d" stroke="#465275" stroke-width="2.5"/><ellipse cx="24" cy="28" rx="11.5" ry="10.5" fill="#ffe6d2"/><path d="M10 23Q17 16 24 21Q31 16 38 23Q35 12 24 12Q13 12 10 23Z" fill="#ffd04d"/><circle cx="20.5" cy="27" r="2.1" fill="#3b2420"/><circle cx="29.5" cy="27" r="2.1" fill="#3b2420"/><path d="M22 31.5Q25 34.5 28 31.5" fill="none" stroke="#9e504b" stroke-width="2" stroke-linecap="round"/></svg>';
      case 'heart':
        return '<svg viewBox="0 0 48 44"><path d="M24 38C10 28.5 4 21 4 13.5C4 7.5 8.8 3.5 14.2 3.5C18.2 3.5 21.8 5.8 24 9.5C26.2 5.8 29.8 3.5 33.8 3.5C39.2 3.5 44 7.5 44 13.5C44 21 38 28.5 24 38Z" fill="#f4538a" stroke="#450b20" stroke-width="3" stroke-linejoin="round"/><circle cx="19" cy="18" r="2.3" fill="#3b0c1b"/><circle cx="31" cy="18" r="2.3" fill="#3b0c1b"/><path d="M20 23.5Q25 25 30 23.5Q28.5 29.5 25 29.5Q21.5 29.5 20 23.5Z" fill="#d93829" stroke="#3b0c1b" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      case 'purple':
        return '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#9954ff" stroke="#290c42" stroke-width="3"/><circle cx="19.5" cy="21.5" r="2.6" fill="#25073d"/><circle cx="30.5" cy="21.5" r="2.6" fill="#25073d"/><path d="M19.5 26.5Q25 28 30.5 26.5Q28.8 33 25 33Q21.2 33 19.5 26.5Z" fill="#47126b" stroke="#25073d" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      case 'pink':
        return '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#ff82b8" stroke="#470f28" stroke-width="3"/><circle cx="19.5" cy="21.5" r="2.6" fill="#3d0c22"/><circle cx="30.5" cy="21.5" r="2.6" fill="#3d0c22"/><path d="M19.5 26.5Q25 28 30.5 26.5Q28.8 33 25 33Q21.2 33 19.5 26.5Z" fill="#8c1d4c" stroke="#3d0c22" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      case 'spike':
        return '<svg viewBox="0 0 48 48"><polygon points="24,2 27.5,9.5 34.5,4.5 34,12.5 42.5,11.5 38,18.5 46,22 39,26.5 45,33 36.5,33.5 39,41.5 31,38 29,46 24,39.5 19,46 17,38 9,41.5 11.5,33.5 3,33 9,26.5 2,22 10,18.5 5.5,11.5 14,12.5 13.5,4.5 20.5,9.5" fill="#121218"/><circle cx="18" cy="24" r="4.5" fill="#ffffff"/><circle cx="30" cy="24" r="4.5" fill="#ffffff"/><circle cx="18.6" cy="24.2" r="2.3" fill="#0a0a0e"/><circle cx="29.4" cy="24.2" r="2.3" fill="#0a0a0e"/><path d="M12.5 18.5L22.5 22.2L22 19L13 16Z" fill="#0a0a0e"/><path d="M35.5 18.5L25.5 22.2L26 19L35 16Z" fill="#0a0a0e"/></svg>';
      default:
        return '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#f23b3b" stroke="#3b0d0c" stroke-width="3"/><circle cx="19.2" cy="21" r="2.6" fill="#330808"/><circle cx="30.8" cy="21" r="2.6" fill="#330808"/><path d="M19 26Q25 27.8 31 26Q29.2 33 25 33Q20.8 33 19 26Z" fill="#4a0b0b" stroke="#330808" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    }
  }

  updateGrandPrixResultStandings(standings = []) {
    if (!this.grandPrixResultListEl || !Array.isArray(standings)) return;
    const gp = this.game.miniMagicalGrandPrix;
    const key = standings
      .map((s) => `${s.rank}:${s.id}:${s.finished ? (gp ? gp.formatTime(s.finishTime) : s.finishTime) : 'run'}`)
      .join('|');
    if (this._lastGpResultKey === key) return;
    this._lastGpResultKey = key;

    this.grandPrixResultListEl.innerHTML = '';
    for (const s of standings) {
      const row = document.createElement('div');
      row.className = 'gp-res-row';
      if (s.rank <= 3) row.classList.add(`rank-${s.rank}`);
      if (s.isPlayer) row.classList.add('is-you');

      const rankEl = document.createElement('span');
      rankEl.className = 'gp-res-rank';
      rankEl.textContent = `${s.rank}位`;

      const faceEl = document.createElement('span');
      faceEl.className = 'gp-res-face';
      faceEl.innerHTML = this._getGrandPrixRacerSvg(s.id);

      const nameWrap = document.createElement('span');
      nameWrap.className = 'gp-res-name-wrap';

      const nameEl = document.createElement('span');
      nameEl.className = 'gp-res-name';
      nameEl.textContent = s.name;
      nameWrap.appendChild(nameEl);

      if (s.isPlayer) {
        const youEl = document.createElement('span');
        youEl.className = 'gp-res-you';
        youEl.textContent = 'YOU';
        nameWrap.appendChild(youEl);
      }

      const timeEl = document.createElement('span');
      timeEl.className = 'gp-res-time';
      if (s.finished && gp) {
        timeEl.textContent = gp.formatTime(s.finishTime);
      } else {
        timeEl.textContent = 'そうこう中';
        timeEl.classList.add('running');
      }

      row.appendChild(rankEl);
      row.appendChild(faceEl);
      row.appendChild(nameWrap);
      row.appendChild(timeEl);
      this.grandPrixResultListEl.appendChild(row);
    }
  }

  showGrandPrixResult(rank, timeText, bestRank, bestTimeText, isNewRecord, standings = []) {
    if (this.btnGrandPrixQuit) this.btnGrandPrixQuit.classList.add('hidden');
    if (this.grandPrixQuitModal) this.grandPrixQuitModal.classList.add('hidden');
    if (this.btnBroomSpeed) {
      this.btnBroomSpeed.classList.add('hidden');
      this.btnBroomSpeed.classList.remove('pressed');
    }
    if (this.grandPrixResultEl) this.grandPrixResultEl.classList.remove('hidden');
    if (this.grandPrixResultRankEl) {
      this.grandPrixResultRankEl.textContent = `${rank}位！`;
      this.grandPrixResultRankEl.classList.toggle('rank-1', rank === 1);
    }
    if (this.grandPrixResultTimeEl) {
      this.grandPrixResultTimeEl.textContent = `TIME ${timeText}`;
    }
    if (this.grandPrixResultBestEl) {
      const rankStr = typeof bestRank === 'number' ? `さいこう ${bestRank}位` : '';
      const timeStr = bestTimeText ? `ベスト ${bestTimeText}` : '';
      this.grandPrixResultBestEl.textContent = [rankStr, timeStr].filter(Boolean).join(' ／ ');
    }
    if (this.grandPrixResultBadgeEl) {
      this.grandPrixResultBadgeEl.classList.toggle('hidden', !isNewRecord);
    }
    this._lastGpResultKey = '';
    this.updateGrandPrixResultStandings(standings);
  }

  showGrandPrixIntro(top3 = []) {
    if (this.gpLeaderboardListEl) {
      const rows = this.gpLeaderboardListEl.querySelectorAll('.gp-lb-row');
      rows.forEach((row, idx) => {
        const rankEl = row.querySelector('.gp-lb-rank');
        const timeEl = row.querySelector('.gp-lb-time');
        const rec = Array.isArray(top3) ? top3[idx] : null;
        if (rec && typeof rec.rank === 'number' && typeof rec.time === 'number') {
          row.classList.remove('is-empty');
          if (rankEl) rankEl.textContent = `${rec.rank}位`;
          if (timeEl && this.game.miniMagicalGrandPrix) {
            timeEl.textContent = this.game.miniMagicalGrandPrix.formatTime(rec.time);
          }
        } else {
          row.classList.add('is-empty');
          if (rankEl) rankEl.textContent = '---';
          if (timeEl) timeEl.textContent = '--:--.--';
        }
      });
    }

    if (this.btnJumpEl) this.btnJumpEl.classList.add('hidden');
    if (this.btnWings) this.btnWings.classList.add('hidden');
    if (this.btnSunglasses) this.btnSunglasses.classList.add('hidden');
    if (this.btnChat) this.btnChat.classList.add('hidden');
    if (this.btnChatClear) this.btnChatClear.classList.add('hidden');
    if (this.leftTouchZoneEl) this.leftTouchZoneEl.classList.add('hidden');
    if (this.rightTouchZoneEl) this.rightTouchZoneEl.classList.add('hidden');
    if (this.grandPrixIntroEl) this.grandPrixIntroEl.classList.remove('hidden');
  }

  hideGrandPrixIntro() {
    if (this.grandPrixIntroEl) this.grandPrixIntroEl.classList.add('hidden');
  }

  hideGrandPrixUI() {
    this.hideGrandPrixIntro();
    this._lastGpResultKey = '';
    if (this.grandPrixResultListEl) this.grandPrixResultListEl.innerHTML = '';
    if (this.grandPrixHudEl) this.grandPrixHudEl.classList.add('hidden');
    if (this.btnGrandPrixQuit) this.btnGrandPrixQuit.classList.add('hidden');
    if (this.grandPrixQuitModal) this.grandPrixQuitModal.classList.add('hidden');
    if (this.grandPrixResultEl) this.grandPrixResultEl.classList.add('hidden');
    if (this.grandPrixResultBadgeEl) this.grandPrixResultBadgeEl.classList.add('hidden');
    if (this.btnBroomSpeed) {
      this.btnBroomSpeed.classList.add('hidden');
      this.btnBroomSpeed.classList.remove('pressed');
    }
    this.hideRaceHud();
    this.hideRaceCenterBanner();
    if (this.leftTouchZoneEl) this.leftTouchZoneEl.classList.remove('hidden');
    if (this.rightTouchZoneEl) this.rightTouchZoneEl.classList.remove('hidden');
    if (this.btnJumpEl) this.btnJumpEl.classList.remove('hidden');
    if (this.btnChat) this.btnChat.classList.remove('hidden');
    if (this.btnChatClear) {
      const hasChat = !!(this.game.player && this.game.player.chatText);
      this.btnChatClear.classList.toggle('hidden', !hasChat);
    }
  }

  hideRaceHud() {
    if (this.raceHudEl) this.raceHudEl.classList.add('hidden');
  }

  showRaceCenterBanner(mainText, mode = 'count', subText = '') {
    if (!this.raceCenterBannerEl || !this.raceCenterMainEl) return;
    const key = `${mode}|${mainText}|${subText}`;
    this.raceCenterBannerEl.classList.remove('hidden');
    if (this._lastRaceCenterKey !== key) {
      this._lastRaceCenterKey = key;
      this.raceCenterMainEl.textContent = mainText;
      this.raceCenterMainEl.classList.remove('start', 'goal');
      if (mode === 'start') this.raceCenterMainEl.classList.add('start');
      else if (mode === 'goal') this.raceCenterMainEl.classList.add('goal');

      this.raceCenterMainEl.style.animation = 'none';
      void this.raceCenterMainEl.offsetWidth;
      this.raceCenterMainEl.style.animation = '';

      if (this.raceCenterSubEl) {
        if (subText) {
          this.raceCenterSubEl.textContent = subText;
          this.raceCenterSubEl.classList.remove('hidden');
        } else {
          this.raceCenterSubEl.classList.add('hidden');
        }
      }
    }
  }

  hideRaceCenterBanner() {
    this._lastRaceCenterKey = '';
    if (this.raceCenterBannerEl) this.raceCenterBannerEl.classList.add('hidden');
    if (this.raceCenterSubEl) this.raceCenterSubEl.classList.add('hidden');
  }

  setRaceControlsMode(active, allowInput = true, showQuit = false) {
    if (this.btnRaceQuit) {
      this.btnRaceQuit.classList.toggle('hidden', !(active && showQuit));
    }
    if (active) {
      if (this.rightTouchZoneEl) this.rightTouchZoneEl.classList.add('hidden');
      if (this.leftTouchZoneEl) this.leftTouchZoneEl.classList.toggle('hidden', !allowInput);
      if (this.btnJumpEl) this.btnJumpEl.classList.toggle('hidden', !allowInput);
      if (this.btnChat) this.btnChat.classList.add('hidden');
      if (this.btnChatClear) this.btnChatClear.classList.add('hidden');
    } else {
      if (this.rightTouchZoneEl) this.rightTouchZoneEl.classList.remove('hidden');
      if (this.leftTouchZoneEl) this.leftTouchZoneEl.classList.remove('hidden');
      if (this.btnJumpEl) this.btnJumpEl.classList.remove('hidden');
      if (this.btnChat) this.btnChat.classList.remove('hidden');
      if (this.btnChatClear) {
        const hasChat = !!(this.game.player && this.game.player.chatText);
        this.btnChatClear.classList.toggle('hidden', !hasChat);
      }
    }
  }

  hideRaceUI() {
    this.hideRaceHud();
    this.hideRaceCenterBanner();
    if (this.raceQuitModal) this.raceQuitModal.classList.add('hidden');
    this.setRaceControlsMode(false, true, false);
  }

  showHideSeekTimeSelect() {
    if (this.hideseekTimeSelectModal) {
      this.hideseekTimeSelectModal.classList.remove('hidden');
    }
  }

  hideHideSeekTimeSelect() {
    if (this.hideseekTimeSelectModal) {
      this.hideseekTimeSelectModal.classList.add('hidden');
    }
  }

  updateHideSeekUI(timeLeft, foundCount, gaugeRatio, sunglassesOn, showQuit = false) {
    if (this.hideseekHudEl) {
      this.hideseekHudEl.classList.remove('hidden');
    }
    if (this.btnHideSeekQuit) {
      this.btnHideSeekQuit.classList.toggle('hidden', !showQuit);
    }
    if (this.hideseekTimeValueEl) {
      const sec = Math.ceil(Math.max(0, timeLeft));
      this.hideseekTimeValueEl.textContent = `${sec}s`;
      this.hideseekTimeValueEl.classList.toggle('urgent', sec <= 10 && timeLeft > 0);
    }
    if (this.hideseekCountValueEl) {
      this.hideseekCountValueEl.textContent = `${foundCount}回`;
    }
    const clamped = THREE.MathUtils.clamp(gaugeRatio, 0, 1);
    if (this.hideseekGaugeFillEl) {
      const fillH = 13 * clamped;
      this.hideseekGaugeFillEl.setAttribute('y', (18 - fillH).toFixed(2));
      this.hideseekGaugeFillEl.setAttribute('height', fillH.toFixed(2));
    }
    if (this.hideseekGaugeWrapEl) {
      this.hideseekGaugeWrapEl.classList.toggle('active', !!sunglassesOn);
      this.hideseekGaugeWrapEl.classList.toggle('low', clamped < 0.25);
    }
  }

  showHideSeekResult(foundCount, isNewRecord) {
    if (this.btnHideSeekQuit) this.btnHideSeekQuit.classList.add('hidden');
    if (this.hideseekQuitModal) this.hideseekQuitModal.classList.add('hidden');
    if (this.hideseekResultEl) this.hideseekResultEl.classList.remove('hidden');
    if (this.hideseekResultValueEl) {
      this.hideseekResultValueEl.textContent = `${foundCount}回 みつけた！`;
    }
    if (this.hideseekResultBadgeEl) {
      this.hideseekResultBadgeEl.classList.toggle('hidden', !isNewRecord);
    }
  }

  hideHideSeekUI() {
    this.hideHideSeekTimeSelect();
    if (this.btnHideSeekQuit) this.btnHideSeekQuit.classList.add('hidden');
    if (this.hideseekQuitModal) this.hideseekQuitModal.classList.add('hidden');
    if (this.hideseekHudEl) this.hideseekHudEl.classList.add('hidden');
    if (this.hideseekResultEl) this.hideseekResultEl.classList.add('hidden');
    if (this.hideseekResultBadgeEl) this.hideseekResultBadgeEl.classList.add('hidden');
    if (this.hideSeekMaimaiBubble) this.hideSeekMaimaiBubble.classList.add('hidden');
  }

  updateBroomUI(passedRings, totalRings, elapsedTimeText, showSpeedBtn = true) {
    if (this.broomHudEl) this.broomHudEl.classList.remove('hidden');
    if (this.broomRingsValueEl) this.broomRingsValueEl.textContent = `${passedRings} / ${totalRings}`;
    if (this.broomTimerValueEl) this.broomTimerValueEl.textContent = elapsedTimeText;
    if (this.btnBroomQuit) this.btnBroomQuit.classList.remove('hidden');
    if (this.btnBroomSpeed) this.btnBroomSpeed.classList.toggle('hidden', !showSpeedBtn);
    if (this.btnJumpEl) this.btnJumpEl.classList.add('hidden');
    if (this.btnWings) this.btnWings.classList.add('hidden');
    if (this.btnSunglasses) this.btnSunglasses.classList.add('hidden');
    if (this.btnChat) this.btnChat.classList.add('hidden');
    if (this.btnChatClear) this.btnChatClear.classList.add('hidden');
  }

  hideBroomUI() {
    if (this.broomHudEl) this.broomHudEl.classList.add('hidden');
    if (this.btnBroomQuit) this.btnBroomQuit.classList.add('hidden');
    if (this.btnBroomSpeed) {
      this.btnBroomSpeed.classList.add('hidden');
      this.btnBroomSpeed.classList.remove('pressed');
    }
    if (this.broomQuitModal) this.broomQuitModal.classList.add('hidden');
    if (this.btnJumpEl) this.btnJumpEl.classList.remove('hidden');
    if (this.btnChat) this.btnChat.classList.remove('hidden');
    if (this.btnChatClear) {
      const hasChat = !!(this.game.player && this.game.player.chatText);
      this.btnChatClear.classList.toggle('hidden', !hasChat);
    }
  }

  updatePinballUI(scoreText, combo, mult, isNight, runState, chargeRatio, weather = null, weatherTimeLeft = 0) {
    if (this.pinballHudEl) {
      this.pinballHudEl.classList.remove('hidden');
    }
    if (this.pinballScoreValueEl) {
      this.pinballScoreValueEl.textContent = scoreText;
    }
    if (this.pinballComboPillEl) {
      const showCombo = combo >= 2;
      this.pinballComboPillEl.classList.toggle('hidden', !showCombo);
      if (showCombo) {
        this.pinballComboPillEl.textContent = `${combo} HIT (x${mult.toFixed(1)})`;
      }
    }
    if (this.pinballPhasePillEl) {
      this.pinballPhasePillEl.classList.toggle('night', !!isNight);
      this.pinballPhasePillEl.textContent = isNight ? '🌙 よる (+20%)' : '☀ ひる';
    }
    if (this.pinballWeatherPillEl) {
      const hasWeather = !!weather && weatherTimeLeft > 0;
      this.pinballWeatherPillEl.classList.toggle('hidden', !hasWeather);
      this.pinballWeatherPillEl.classList.remove('sun', 'rain', 'cloud');
      if (hasWeather) {
        const sec = Math.max(1, Math.ceil(weatherTimeLeft));
        this.pinballWeatherPillEl.classList.add(weather);
        if (weather === 'sun') {
          this.pinballWeatherPillEl.textContent = `☀ 2倍 ${sec}s`;
        } else if (weather === 'rain') {
          this.pinballWeatherPillEl.textContent = `☔ あめ ${sec}s`;
        } else {
          this.pinballWeatherPillEl.textContent = `☁ くもり ${sec}s`;
        }
      }
    }

    const isLaunch = runState === 'launch_ready';
    const isPlaying = runState === 'playing';
    const isGoal = runState === 'goal_wait';

    if (this.pinballChargeGuideEl) {
      this.pinballChargeGuideEl.classList.toggle('hidden', !isLaunch);
    }
    if (this.pinballChargeFillEl) {
      const pct = Math.round(THREE.MathUtils.clamp(chargeRatio || 0, 0, 1) * 100);
      this.pinballChargeFillEl.style.width = `${pct}%`;
    }

    if (this.btnFlipperLeft) {
      this.btnFlipperLeft.classList.toggle('hidden', !isPlaying);
    }
    if (this.btnFlipperRight) {
      this.btnFlipperRight.classList.toggle('hidden', !isPlaying);
    }
    if (!isPlaying && this._flipperResetters) {
      for (const fn of this._flipperResetters) fn();
    }

    if (this.leftTouchZoneEl) this.leftTouchZoneEl.classList.add('hidden');
    if (this.rightTouchZoneEl) this.rightTouchZoneEl.classList.add('hidden');
    if (this.btnJumpEl) this.btnJumpEl.classList.toggle('hidden', !isLaunch);
    if (this.btnChat) this.btnChat.classList.toggle('hidden', isPlaying || isGoal || isLaunch);
    if (this.btnChatClear && (isPlaying || isGoal || isLaunch)) {
      this.btnChatClear.classList.add('hidden');
    }
  }

  showPinballEventPop(text, type = 'bonus') {
    if (!this.pinballEventPopEl) return;
    this.pinballEventPopEl.textContent = text;
    this.pinballEventPopEl.classList.remove('hidden', 'bonus', 'sun', 'night', 'damage');
    if (type) this.pinballEventPopEl.classList.add(type);
    void this.pinballEventPopEl.offsetWidth;
    this.pinballEventPopTimer = 1.9;
  }

  showPinballResult(scoreText, isNewRecord) {
    if (!this.pinballResultEl) return;
    this.pinballResultEl.classList.remove('hidden');
    if (this.pinballResultValueEl) this.pinballResultValueEl.textContent = scoreText;
    if (this.pinballResultBadgeEl) this.pinballResultBadgeEl.classList.toggle('hidden', !isNewRecord);
    if (this.pinballResultChoicesEl) this.pinballResultChoicesEl.classList.add('hidden');
  }

  showPinballResultChoices() {
    if (this.pinballResultChoicesEl) {
      this.pinballResultChoicesEl.classList.remove('hidden');
    }
  }

  hidePinballUI() {
    if (this.pinballHudEl) this.pinballHudEl.classList.add('hidden');
    if (this.pinballWeatherPillEl) {
      this.pinballWeatherPillEl.classList.add('hidden');
      this.pinballWeatherPillEl.classList.remove('sun', 'rain', 'cloud');
    }
    if (this.pinballEventPopEl) this.pinballEventPopEl.classList.add('hidden');
    this.pinballEventPopTimer = 0;
    if (this.pinballChargeGuideEl) this.pinballChargeGuideEl.classList.add('hidden');
    if (this.btnFlipperLeft) {
      this.btnFlipperLeft.classList.add('hidden');
    }
    if (this.btnFlipperRight) {
      this.btnFlipperRight.classList.add('hidden');
    }
    if (this._flipperResetters) {
      for (const fn of this._flipperResetters) fn();
    }
    if (this.pinballResultEl) this.pinballResultEl.classList.add('hidden');
    if (this.pinballResultBadgeEl) this.pinballResultBadgeEl.classList.add('hidden');
    if (this.pinballResultChoicesEl) this.pinballResultChoicesEl.classList.add('hidden');

    if (this.leftTouchZoneEl) this.leftTouchZoneEl.classList.remove('hidden');
    if (this.rightTouchZoneEl) this.rightTouchZoneEl.classList.remove('hidden');
    if (this.btnJumpEl) this.btnJumpEl.classList.remove('hidden');
    if (this.btnChat) this.btnChat.classList.remove('hidden');
    if (this.btnChatClear) {
      const hasChat = !!(this.game.player && this.game.player.chatText);
      this.btnChatClear.classList.toggle('hidden', !hasChat);
    }
  }

  hideRemoteBubble() {
    this.remoteBubble.classList.add('hidden');
  }

  applyStartGameUI(mode, roomId, isYellow) {
    this.titleScreen.classList.add('hidden');
    this.joinModal.classList.add('hidden');
    this.chatModal.classList.add('hidden');
    this.shopModal.classList.add('hidden');
    this.settingsModal.classList.add('hidden');
    this.setSunglassesOverlay(false);
    this.hideSliderTimer();
    this.hideFlyHud();
    this.hideFlyResult();
    this.hidePinballUI();
    this.hideRaceUI();
    this.hideHideSeekUI();
    this.hideBroomUI();
    this.hideGrandPrixIntro();
    this.hideGrandPrixUI();
    this.hud.classList.remove('hidden');
    this.hideDialogue();

    this.btnChatClear.classList.add('hidden');
    this.localBubble.classList.add('hidden');
    this.remoteBubble.classList.add('hidden');
    this.portalInfoBubble.classList.add('hidden');
    this.joystickKnob.classList.toggle('yellow', isYellow);

    if (mode === 'solo') {
      this.roomBadge.classList.add('hidden');
      this.btnWarpPartner.classList.add('hidden');
    } else {
      this.roomBadge.classList.remove('hidden');
      this.roomIdValue.textContent = roomId;
      if (mode === 'host') {
        this.setPartnerStatus('あいてをまっています…', false);
        this.btnWarpPartner.classList.add('hidden');
      } else {
        this.setPartnerStatus('2人プレイ中', true);
        this.btnWarpPartner.classList.remove('hidden');
      }
    }
  }

  applyBackToTitleUI() {
    this.chatModal.classList.add('hidden');
    this.shopModal.classList.add('hidden');
    this.settingsModal.classList.add('hidden');
    this.setSunglassesOverlay(false);
    this.hideSliderTimer();
    this.hideFlyHud();
    this.hideFlyResult();
    this.hidePinballUI();
    this.hideRaceUI();
    this.hideHideSeekUI();
    this.hideBroomUI();
    this.hideGrandPrixUI();
    this.hud.classList.add('hidden');
    this.roomBadge.classList.add('hidden');
    this.btnWarpPartner.classList.add('hidden');
    if (this.btnSunglasses) this.btnSunglasses.classList.add('hidden');
    this.btnWings.classList.add('hidden');
    this.btnChatClear.classList.add('hidden');
    this.toastBanner.classList.add('hidden');
    this.localBubble.classList.add('hidden');
    this.remoteBubble.classList.add('hidden');
    this.portalInfoBubble.classList.add('hidden');
    this.titleScreen.classList.remove('hidden');
    this.hideDialogue();
    this.joystickKnob.classList.remove('yellow');
  }

  updateTimers(dt, isAsking) {
    if (this.dialogueTimer > 0 && !isAsking) {
      this.dialogueTimer -= dt;
      if (this.dialogueTimer <= 0) {
        this.hideDialogue();
      }
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastBanner.classList.add('hidden');
      }
    }

    if (this.pinballEventPopTimer > 0) {
      this.pinballEventPopTimer -= dt;
      if (this.pinballEventPopTimer <= 0 && this.pinballEventPopEl) {
        this.pinballEventPopEl.classList.add('hidden');
      }
    }
  }

  updateChatBubbles() {
    const game = this.game;
    if (game.currentArea === 'mini_magicBroom' || game.currentArea === 'mini_magicalGrandPrix') {
      this.localBubble.classList.add('hidden');
      this.remoteBubble.classList.add('hidden');
      return;
    }
    game.camera.updateMatrixWorld();
    this._updateSingleBubble(game.player, this.localBubble, this.localBubbleText);
    if (game.remotePlayer && game.remoteArea === game.currentArea) {
      this._updateSingleBubble(game.remotePlayer, this.remoteBubble, this.remoteBubbleText);
    } else {
      this.remoteBubble.classList.add('hidden');
    }
    this._updateHideSeekMaimaiBubble();
    this._updatePortalInfoBubble();
  }

  _updateHideSeekMaimaiBubble() {
    if (!this.hideSeekMaimaiBubble || !this.hideSeekMaimaiBubbleText) return;
    const game = this.game;
    if (!game.isPlaying || game.currentArea !== 'mini_hideSeek' || !game.miniHideSeek) {
      this.hideSeekMaimaiBubble.classList.add('hidden');
      return;
    }
    const info = game.miniHideSeek.getMaimaiBubbleInfo();
    if (!info.visible || !info.position) {
      this.hideSeekMaimaiBubble.classList.add('hidden');
      return;
    }

    const camera = game.camera;
    this._tmpBubblePos.copy(info.position);
    const dist = camera.position.distanceTo(this._tmpBubblePos);
    if (dist > 110) {
      this.hideSeekMaimaiBubble.classList.add('hidden');
      return;
    }

    this._tmpBubblePos.applyMatrix4(camera.matrixWorldInverse);
    if (this._tmpBubblePos.z >= -0.2) {
      this.hideSeekMaimaiBubble.classList.add('hidden');
      return;
    }

    this._tmpBubblePos.applyMatrix4(camera.projectionMatrix);
    const sx = (this._tmpBubblePos.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-this._tmpBubblePos.y * 0.5 + 0.5) * window.innerHeight;
    const scale = THREE.MathUtils.clamp(10.5 / Math.max(4, dist), 0.72, 1.12);

    if (this.hideSeekMaimaiBubbleText.textContent !== info.text) {
      this.hideSeekMaimaiBubbleText.textContent = info.text;
    }
    this.hideSeekMaimaiBubble.classList.remove('hidden');
    this.hideSeekMaimaiBubble.style.transform = `translate3d(${sx + 16 * scale}px, ${sy - 10 * scale}px, 0) translate(0, -100%) scale(${scale})`;
  }

  _updatePortalInfoBubble() {
    const game = this.game;
    if (!this.portalInfoBubble) return;
    if (!game.isPlaying || game.currentArea !== 'castle' || game.isAreaTransitioning) {
      this.portalInfoBubble.classList.add('hidden');
      return;
    }

    const pz = game.castleInterior.portalZ;
    const fx = game.castleInterior.flyPortalX;
    const fz = game.castleInterior.flyPortalZ;
    const px = game.castleInterior.pinballPortalX;
    const ppz = game.castleInterior.pinballPortalZ;
    const hx = game.castleInterior.hideSeekPortalX;
    const hz = game.castleInterior.hideSeekPortalZ;
    const gpx = game.castleInterior.grandPrixPortalX;
    const gpz = game.castleInterior.grandPrixPortalZ;
    const distSlider = Math.hypot(game.player.position.x, game.player.position.z - pz);
    const distFly = Math.hypot(game.player.position.x - fx, game.player.position.z - fz);
    const distPinball = Math.hypot(game.player.position.x - px, game.player.position.z - ppz);
    const distHideSeek = Math.hypot(game.player.position.x - hx, game.player.position.z - hz);
    const distGrandPrix = Math.hypot(game.player.position.x - gpx, game.player.position.z - gpz);

    let nearest = 'slider';
    let minDist = distSlider;
    if (distFly < minDist) {
      nearest = 'fly';
      minDist = distFly;
    }
    if (distPinball < minDist) {
      nearest = 'pinball';
      minDist = distPinball;
    }
    if (distHideSeek < minDist) {
      nearest = 'hideSeek';
      minDist = distHideSeek;
    }
    if (distGrandPrix < minDist) {
      nearest = 'grandPrix';
      minDist = distGrandPrix;
    }

    if (minDist > 6.8) {
      this.portalInfoBubble.classList.add('hidden');
      return;
    }

    if (this.portalInfoTitleEl && this.portalInfoDescEl) {
      if (nearest === 'fly') {
        this.portalInfoTitleEl.textContent = 'フライコンテスト';
        this.portalInfoDescEl.innerHTML = '天使のはねで遠くまでとぼう！<br>光の輪をくぐるとジャンプかいふく！';
      } else if (nearest === 'pinball') {
        this.portalInfoTitleEl.textContent = 'ピンボールパニック';
        this.portalInfoDescEl.innerHTML = 'スーパーボールグミでだいジャンプ！<br>フリッパーで高とくてんをめざそう！';
      } else if (nearest === 'hideSeek') {
        this.portalInfoTitleEl.textContent = 'とうめいかくれんぼ';
        this.portalInfoDescEl.innerHTML = 'サングラスをひろってさがそう！<br>90びょうで何回みつけられるかな？';
      } else if (nearest === 'grandPrix') {
        this.portalInfoTitleEl.textContent = 'マジカル フライ グランプリ';
        this.portalInfoDescEl.innerHTML = 'ほうきにのって8人でレース！<br>わっかをくぐって1位をめざそう！';
      } else {
        this.portalInfoTitleEl.textContent = 'スカイスライダー';
        this.portalInfoDescEl.innerHTML = 'まえ：かそく ／ さゆう：ラインとり<br>ジャンプ：おじゃま雲をよけよう！';
      }
    }

    if (nearest === 'fly') {
      this._tmpBubblePos.set(fx, 3.85, fz);
    } else if (nearest === 'pinball') {
      this._tmpBubblePos.set(px, 3.85, ppz);
    } else if (nearest === 'hideSeek') {
      this._tmpBubblePos.set(hx, 3.85, hz);
    } else if (nearest === 'grandPrix') {
      this._tmpBubblePos.set(gpx, 3.85, gpz);
    } else {
      this._tmpBubblePos.set(0, 3.85, pz);
    }
    const camDist = game.camera.position.distanceTo(this._tmpBubblePos);
    this._tmpBubblePos.applyMatrix4(game.camera.matrixWorldInverse);
    if (this._tmpBubblePos.z >= -0.2) {
      this.portalInfoBubble.classList.add('hidden');
      return;
    }

    this._tmpBubblePos.applyMatrix4(game.camera.projectionMatrix);
    const sx = (this._tmpBubblePos.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-this._tmpBubblePos.y * 0.5 + 0.5) * window.innerHeight;
    const scale = THREE.MathUtils.clamp(11.5 / Math.max(4.5, camDist), 0.72, 1.05);

    this.portalInfoBubble.classList.remove('hidden');
    this.portalInfoBubble.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%) scale(${scale})`;
  }

  _updateSingleBubble(playerObj, bubbleEl, textEl) {
    const camera = this.game.camera;
    if (!playerObj || !playerObj.chatText) {
      bubbleEl.classList.add('hidden');
      return;
    }

    this._tmpBubblePos.set(
      playerObj.position.x,
      playerObj.position.y + playerObj.radius + 0.3,
      playerObj.position.z
    );

    const dist = camera.position.distanceTo(this._tmpBubblePos);
    if (dist > 110) {
      bubbleEl.classList.add('hidden');
      return;
    }

    this._tmpBubblePos.applyMatrix4(camera.matrixWorldInverse);
    if (this._tmpBubblePos.z >= -0.2) {
      bubbleEl.classList.add('hidden');
      return;
    }

    this._tmpBubblePos.applyMatrix4(camera.projectionMatrix);

    const sx = (this._tmpBubblePos.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-this._tmpBubblePos.y * 0.5 + 0.5) * window.innerHeight;
    const scale = THREE.MathUtils.clamp(10.5 / Math.max(4, dist), 0.65, 1.05);

    if (textEl.textContent !== playerObj.chatText) {
      textEl.textContent = playerObj.chatText;
    }
    bubbleEl.classList.toggle('yellow', playerObj.colorTheme === 'yellow');
    bubbleEl.classList.remove('hidden');
    bubbleEl.style.transform = `translate3d(${sx + 16 * scale}px, ${sy - 10 * scale}px, 0) translate(0, -100%) scale(${scale})`;
  }
}
