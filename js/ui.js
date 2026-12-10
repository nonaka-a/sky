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
        hasRecord: () => !!(game.miniSkySlider && game.miniSkySlider.bestTimes.length > 0),
        clear: () => game.miniSkySlider && game.miniSkySlider.clearBestTimes()
      },
      {
        id: 'flyContest',
        name: 'フライコンテスト',
        hasRecord: () => !!(game.miniFlyContest && game.miniFlyContest.bestDistances.length > 0),
        clear: () => game.miniFlyContest && game.miniFlyContest.clearBestDistances()
      },
      {
        id: 'pinball',
        name: 'ピンボールパニック',
        hasRecord: () => !!(game.miniPinball && game.miniPinball.bestScores.length > 0),
        clear: () => game.miniPinball && game.miniPinball.clearBestScores()
      },
      {
        id: 'hideSeek',
        name: 'とうめいかくれんぼ',
        hasRecord: () => !!(game.miniHideSeek && game.miniHideSeek.bestCounts.length > 0),
        clear: () => game.miniHideSeek && game.miniHideSeek.clearBestCounts()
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
    const isNarration = speaker === 'narration';
    this.dialogueBox.classList.toggle('star', isStar);
    this.dialogueBox.classList.toggle('purple', isPurple);
    this.dialogueBox.classList.toggle('pink', isPink);
    this.dialogueBox.classList.toggle('angel', isAngel);
    this.dialogueBox.classList.toggle('giantRed', isGiantRed);
    this.dialogueBox.classList.toggle('transparent', isTransparent);
    this.dialogueBox.classList.toggle('white', isWhite);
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
                          : (isWhite ? 'しろまいまい' : 'ハートちゃん'))))));

    this.dialogueAvatarHeart.classList.toggle('hidden', isStar || isPurple || isPink || isAngel || isGiantRed || isTransparent || isWhite || isNarration);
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

  updateRaceHud(rank) {
    if (!this.raceHudEl || !this.raceRankValueEl) return;
    this.raceHudEl.classList.remove('hidden');
    this.raceRankValueEl.textContent = `${rank}位`;
    this.raceRankValueEl.classList.remove('rank-1', 'rank-2', 'rank-3');
    if (rank === 1) this.raceRankValueEl.classList.add('rank-1');
    else if (rank === 2) this.raceRankValueEl.classList.add('rank-2');
    else if (rank === 3) this.raceRankValueEl.classList.add('rank-3');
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
    if (game.currentArea === 'mini_magicBroom') {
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
    const distSlider = Math.hypot(game.player.position.x, game.player.position.z - pz);
    const distFly = Math.hypot(game.player.position.x - fx, game.player.position.z - fz);
    const distPinball = Math.hypot(game.player.position.x - px, game.player.position.z - ppz);
    const distHideSeek = Math.hypot(game.player.position.x - hx, game.player.position.z - hz);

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
