class UI{constructor(state,dealer,evaluator,dome,betting,scoring){this.state=state;this.dealer=dealer;this.evaluator=evaluator;this.dome=dome;this.betting=betting;this.scoring=scoring;this._pendingBet=0}init(){this._buildGameScreenHTML();this._attachTopLevelListeners()}showStartScreen(){document.getElementById("startScreen").style.display="";document.getElementById("gameScreen").style.display="none"}showGameScreen(daily=false){document.getElementById("startScreen").style.display="none";document.getElementById("gameScreen").style.display="block";if(typeof jukebox!=="undefined")jukebox.leave();if(typeof domeMusic!=="undefined")domeMusic.start();this.scoring.loadHighScores().then(()=>this.scoring.displayHighScores());this._startSession(daily)}_startSession(daily=false){this.state.reset();this.state.round=1;this.state.depth=1;if(daily&&typeof dailyDome!=="undefined"){this.state.daily=dailyDome.today();dailyDome.begin(this.state.daily);this._renderDailyButton()}this.render()}_startRound(){this.dealer.newRound();const anteResult=this.dome.chargeAnte();if(anteResult.bust){this._handleSessionOver(anteResult);return}this.dealer.dealHoleCards();this._pendingBet=0;this.render()}render(){this._renderHeader();this._renderDepthBar();this._dealMs=0;this._renderCards();this._renderPhasePanel();if(this._statusTimer){clearTimeout(this._statusTimer);this._statusTimer=0}if(this._dealMs>0)this._statusTimer=setTimeout(()=>this._renderHandStatus(),this._dealMs);else this._renderHandStatus();ChipAnim.setChips(this.state.chips);if(typeof chipRain!=="undefined")chipRain.note(this.state.chips);if(typeof domeView!=="undefined")domeView.note(this.state.depth,this.state.phase==="idle");if(typeof domeMusic!=="undefined")domeMusic.setRound(this.state.depth);if(typeof jukebox!=="undefined")jukebox.noteDepth(this.state.depth)}_renderHeader(){this._set("ui-chips",this._chipDisplay(this.state.chips));this._set("ui-bank",this._chipDisplay(this.state.bank));this._set("ui-depth",`${this.state.depth}/${DOME_LAST_DEPTH}`);this._set("ui-ante",this.state.currentAnte)}_renderDepthBar(){const depth=this.state.currentDepthLabel;const daily=this.state.daily?`DAILY DOME ${dailyDome.label(this.state.daily)} · `:"";this._set("ui-depth-label",daily+depth.label.toUpperCase());const preview=this.dome.antePreview(1)[0];const warning=document.getElementById("ui-ante-warning");if(warning){if(preview.ante>this.state.currentAnte){warning.textContent=`⚠ ANTE RISES TO ${preview.ante} NEXT ROUND`;warning.style.display=""}else{warning.style.display="none"}}}_renderCards(){this._renderHoleCards();this._renderCommunityCards()}_renderHoleCards(){const el=document.getElementById("ui-hole-cards");if(!el)return;el.innerHTML="";if(this.state.holeCards.length===0){el.innerHTML='<div class="card-placeholder">?</div><div class="card-placeholder">?</div>';this._shown=new Set;return}let dealt=0;this.state.holeCards.forEach(card=>{card.faceUp=true;const face=card.getHTML();el.appendChild(face);if(this._firstShowing(card))this._dealMs=Math.max(this._dealMs||0,dealAnim.deal(face,card,DEAL_GAP_MS*dealt++))})}_firstShowing(card){if(typeof dealAnim==="undefined")return false;this._shown=this._shown||new Set;const key=`${card.rank}${card.suit}`;if(this._shown.has(key))return false;this._shown.add(key);return true}_renderCommunityCards(){const el=document.getElementById("ui-community-cards");if(!el)return;el.innerHTML="";let dealt=0;for(let i=0;i<5;i++){if(i<this.state.communityCards.length){const card=this.state.communityCards[i];card.faceUp=true;const face=card.getHTML();el.appendChild(face);if(this._firstShowing(card))this._dealMs=Math.max(this._dealMs||0,dealAnim.deal(face,card,DEAL_GAP_MS*dealt++))}else{const placeholder=document.createElement("div");placeholder.className="card-placeholder";placeholder.textContent=i<3?"F":i===3?"T":"R";el.appendChild(placeholder)}}}_renderPhasePanel(){const panel=document.getElementById("ui-phase-panel");if(!panel)return;switch(this.state.phase){case"idle":panel.innerHTML=this._phaseIdle();break;case"betting":panel.innerHTML=this._phaseBetting();break;case"flop":case"turn":case"river":panel.innerHTML=this._phaseStreet();break;case"resolve":panel.innerHTML=this._phaseResolve();break;case"cashout":panel.innerHTML=this._phaseCashOut();break;default:panel.innerHTML=""}this._attachPhaseListeners()}_phaseIdle(){const ante=this.state.currentAnte;const threshold=this.state.currentDomeThreshold;const preview=this.dome.antePreview(2);const chips=this.state.chips;const bank=this.state.bank;const cantAffordAnte=chips<=ante&&bank>0;return`
            <div class="phase-panel idle-panel">
                <div class="phase-title">ROUND ${this.state.round}</div>
                <div class="dome-stats">
                    <div class="dome-stat">
                        <span class="dome-stat-label">ANTE</span>
                        <span class="dome-stat-value">${ante}</span>
                    </div>
                    <div class="dome-stat">
                        <span class="dome-stat-label">DOME THRESHOLD</span>
                        <span class="dome-stat-value">${threshold} PTS</span>
                    </div>
                    <div class="dome-stat">
                        <span class="dome-stat-label">YOUR CHIPS</span>
                        <span class="dome-stat-value">${chips}</span>
                    </div>
                </div>
                <div class="ante-preview">
                    NEXT ANTES: ${preview.map(p=>`<span class="ante-next">ROUND ${p.round}: ${p.ante}</span>`).join(" &middot; ")}
                </div>
                ${cantAffordAnte?`
                <div class="ante-danger">
                    ⚠ YOU CAN'T AFFORD THE ${ante} ANTE. DIG INTO SAVINGS?
                </div>
                <div class="withdraw-label">WITHDRAW FROM BANK:</div>
                <div class="withdraw-quick-picks">
                    ${this.betting.suggestedWithdrawals.map(w=>`
                        <button class="bet-quick-btn withdraw-quick-btn" data-amount="${w}">${w}</button>
                    `).join("")}
                </div>
                <div class="bet-custom">
                    <input type="number"
                           id="withdraw-input"
                           min="0"
                           max="${bank}"
                           value="0"
                           placeholder="Amount to withdraw">
                </div>
                `:""}
                <div class="phase-actions">
                    <button id="btn-start-round" class="action-btn primary" ${cantAffordAnte?'style="display:none"':""}>DEAL CARDS</button>
                    ${cantAffordAnte?`
                    <button id="btn-withdraw-deal" class="action-btn">WITHDRAW & DEAL</button>
                    `:""}
                    <button id="btn-escape-pre" class="action-btn escape-btn" ${this.state.chips<=0&&bank<=0?"disabled":""}>ESCAPE DOME</button>
                </div>
            </div>
        `}_phaseBetting(){const status=this.betting.bettingStatus;const bets=this.betting.suggestedBets;const bank=this.state.bank;const canWithdraw=bank>0&&status.chips<MIN_BET;return`
            <div class="phase-panel betting-panel">
                <div class="phase-title">PLACE YOUR BET</div>
                <div class="phase-subtitle">Pre-flop: ${status.chips} chips available</div>
                ${canWithdraw?`
                <div class="ante-danger">
                    ⚠ NOT ENOUGH CHIPS TO BET MINIMUM (${status.minBet}). DIG INTO SAVINGS?
                </div>
                <div class="withdraw-label">WITHDRAW FROM BANK:</div>
                <div class="withdraw-quick-picks">
                    ${this.betting.suggestedWithdrawals.map(w=>`
                        <button class="bet-quick-btn withdraw-quick-btn" data-amount="${w}">${w}</button>
                    `).join("")}
                </div>
                <div class="bet-custom">
                    <input type="number"
                           id="withdraw-input"
                           min="0"
                           max="${bank}"
                           value="0"
                           placeholder="Amount to withdraw">
                </div>
                `:""}
                <div class="bet-total">BET: ${this._pendingBet}</div>
                <div class="bet-breakdown">${this._chipBreakdown(this._pendingBet)}</div>

                <div class="chip-denom-rows">
                    ${this._chipDenomRowsHTML(this._pendingBet,status.maxBet)}
                </div>

                <div class="bet-custom">
                    <input type="number"
                           id="bet-input"
                           min="${status.minBet}"
                           max="${status.maxBet}"
                           value="${this._pendingBet}"
                           placeholder="${status.minBet}">
                    <div class="risk-indicator" id="risk-indicator">
                        ${this._riskBadge(this._pendingBet)}
                    </div>
                </div>

                <div class="phase-actions">
                    ${canWithdraw?`<button id="btn-withdraw-bet" class="action-btn">WITHDRAW & BET</button>`:""}
                    <button id="btn-place-bet" class="action-btn primary">BET ${this._pendingBet}</button>
                    <button id="btn-check-preflop" class="action-btn">CHECK</button>
                </div>
            </div>
        `}_phaseStreet(){const status=this.betting.bettingStatus;const label=this.dealer.communityLabel.toUpperCase();const next=this.dealer.nextActionLabel.toUpperCase();const allCards=this.state.allCards;let handPreview="";if(allCards.length>=5){const result=this.evaluator.evaluate(allCards);handPreview=`
                <div class="hand-preview">
                    <span class="hand-preview-label">CURRENT BEST:</span>
                    <span class="hand-preview-value">${result.name.toUpperCase()}</span>
                    <span class="hand-preview-pts">${result.points} PTS</span>
                </div>
            `}else if(allCards.length>0){const result=this.evaluator.evaluate(allCards);handPreview=`
                <div class="hand-preview partial">
                    <span class="hand-preview-label">SO FAR:</span>
                    <span class="hand-preview-value">${result.name.toUpperCase()}</span>
                </div>
            `}return`
            <div class="phase-panel street-panel">
                <div class="phase-title">${label}</div>
                <div class="phase-subtitle">Total bet: ${status.currentBet} chips</div>
                ${handPreview}

                <div class="bet-total">RAISE: ${this._pendingBet}</div>
                <div class="bet-breakdown">${this._chipBreakdown(this._pendingBet)}</div>

                <div class="chip-denom-rows">
                    ${this._chipDenomRowsHTML(this._pendingBet,status.maxBet)}
                </div>

                <div class="bet-custom">
                    <input type="number"
                           id="raise-input"
                           min="${status.minBet}"
                           max="${status.maxBet}"
                           value="${this._pendingBet}"
                           placeholder="Raise amount">
                    <div class="risk-indicator" id="risk-indicator">
                        ${this._riskBadge(this._pendingBet)}
                    </div>
                </div>

                <div class="phase-actions">
                    <button id="btn-advance-street" class="action-btn primary">${next}</button>
                    <button id="btn-raise" class="action-btn">RAISE</button>
                    <button id="btn-fold" class="action-btn danger">FOLD</button>
                </div>
            </div>
        `}_phaseResolve(){const resolution=this._lastResolution;const won=resolution.beatDome;const cls=won?"result-win":"result-loss";const banner=won?"▲ BEAT THE DOME":"▼ DOME WINS";return`
            <div class="phase-panel resolve-panel ${cls}">
                <div class="result-banner">${banner}</div>
                <div class="result-hand">${resolution.description.toUpperCase()}</div>
                <div class="result-meta">
                    <span>${resolution.points} PTS</span>
                    <span>vs</span>
                    <span>THRESHOLD: ${resolution.threshold} PTS</span>
                </div>
                <div class="result-chips ${won?"chips-won":"chips-lost"}">
                    ${won?`+${resolution.chipsWon}`:`-${resolution.chipsLost}`} CHIPS
                </div>
                <div class="result-meta result-depth">${!won?"NEXT ROUND: SAME DEPTH":this.dome.reachedBottom?DOME_DEEPER_IN_APP?"THE REST OF THE DOME IS IN THE APP":"THAT WAS THE BOTTOM OF THE DOME":"NEXT ROUND GOES DEEPER"}</div>
                <div class="result-flavor">"${resolution.flavor}"</div>
                <div class="phase-actions">
                    <button id="btn-to-cashout" class="action-btn primary">CONTINUE</button>
                </div>
            </div>
        `}_phaseCashOut(){const cashOuts=this.betting.suggestedCashOuts;const withdrawals=this.betting.suggestedWithdrawals;const chips=this.state.chips;const bank=this.state.bank;const preview=this.dome.antePreview(1)[0];const danger=chips<=preview.ante;return`
            <div class="phase-panel cashout-panel">
                <div class="phase-title">CASH OUT?</div>
                <div class="cashout-totals">
                    <div class="cashout-stat">
                        <span class="cashout-stat-label">CHIPS</span>
                        <span class="cashout-stat-value">${chips}</span>
                    </div>
                    <div class="cashout-stat">
                        <span class="cashout-stat-label">BANK</span>
                        <span class="cashout-stat-value">${bank}</span>
                    </div>
                </div>

                ${danger?`<div class="ante-danger">⚠ NEXT ANTE IS ${preview.ante}: LOW CHIPS</div>`:""}

                <div class="cashout-label">MOVE CHIPS TO BANK:</div>
                <div class="bet-quick-picks">
                    ${cashOuts.map(c=>`
                        <button class="bet-quick-btn cashout-quick-btn" data-amount="${c}">${c}</button>
                    `).join("")}
                </div>

                <div class="bet-custom">
                    <input type="number"
                           id="cashout-input"
                           min="0"
                           max="${chips}"
                           value="0"
                           placeholder="Amount to bank">
                </div>

                <div class="phase-actions">
                    <button id="btn-cashout-partial" class="action-btn">BANK AMOUNT</button>
                    <button id="btn-cashout-all" class="action-btn">BANK ALL</button>
                </div>

                ${bank>0?`
                <div class="withdraw-divider">— OR DIG INTO SAVINGS —</div>
                <div class="withdraw-label">PULL CHIPS FROM BANK:</div>
                <div class="withdraw-quick-picks">
                    ${withdrawals.map(w=>`
                        <button class="bet-quick-btn withdraw-quick-btn" data-amount="${w}">${w}</button>
                    `).join("")}
                </div>
                <div class="bet-custom">
                    <input type="number"
                           id="withdraw-input"
                           min="0"
                           max="${bank}"
                           value="0"
                           placeholder="Amount to withdraw">
                </div>
                <div class="phase-actions">
                    <button id="btn-withdraw-partial" class="action-btn">WITHDRAW AMOUNT</button>
                    <button id="btn-withdraw-all" class="action-btn">WITHDRAW ALL</button>
                </div>
                `:""}

                <div class="phase-actions" style="margin-top:16px">
                    <button id="btn-next-round" class="action-btn primary" ${chips<=0&&bank<=0?"disabled":""}>NEXT ROUND ►</button>
                    <button id="btn-escape" class="action-btn escape-btn">ESCAPE DOME</button>
                </div>
            </div>
        `}_renderHandStatus(){const el=document.getElementById("ui-hand-status");if(!el)return;const allCards=this.state.allCards;if(allCards.length===0){el.innerHTML=`
                <span class="hand-status-item">DOME THRESHOLD: ${this.state.currentDomeThreshold} PTS</span>
            `;return}const result=this.evaluator.evaluate(allCards);const beating=result.points>=this.state.currentDomeThreshold;el.innerHTML=`
            <span class="hand-status-item">BEST: <strong>${result.name.toUpperCase()}</strong> (${result.points} PTS)</span>
            <span class="hand-status-sep">|</span>
            <span class="hand-status-item">THRESHOLD: ${this.state.currentDomeThreshold} PTS</span>
            <span class="hand-status-badge ${beating?"beating":"losing"}">${beating?"▲ BEATING":"▼ LOSING"}</span>
        `}_attachPhaseListeners(){this._on("btn-start-round","click",()=>this._startRound());this._on("btn-escape-pre","click",()=>this._handleEscape());this._onAll(".withdraw-quick-btn","click",e=>{const input=document.getElementById("withdraw-input");if(input)input.value=e.currentTarget.dataset.amount});this._on("btn-withdraw-deal","click",()=>{const input=document.getElementById("withdraw-input");const amount=parseInt(input?.value)||0;const result=this.betting.withdrawFromBank(amount);if(!result.ok){this._showError(result.error);return}if(this.state.chips<=this.state.currentAnte&&this.state.bank>0){this.render();this._showError(`Still short of the ${this.state.currentAnte} ante. Withdraw more.`);return}this._startRound()});this._on("bet-input","input",e=>{this._pendingBet=parseInt(e.target.value)||this.betting.minBet;this._updateBetButton();this._updateRiskIndicator()});this._onAll(".bet-quick-btn:not(.withdraw-quick-btn):not(.cashout-quick-btn)","click",e=>{this._pendingBet=parseInt(e.currentTarget.dataset.amount);const input=document.getElementById("bet-input")||document.getElementById("raise-input");if(input)input.value=this._pendingBet;this._updateBetButton();this._updateRiskIndicator();document.querySelectorAll(".bet-quick-btn").forEach(b=>b.classList.toggle("selected",parseInt(b.dataset.amount)===this._pendingBet))});this._onAll(".chip-plus","click",e=>{const denom=parseInt(e.currentTarget.dataset.denom);this._pendingBet=Math.min(this._pendingBet+denom,this.betting.maxBet);this._syncBetInput();this._updateBetButton();this._updateRiskIndicator();this._renderPhasePanel()});this._onAll(".chip-minus","click",e=>{const denom=parseInt(e.currentTarget.dataset.denom);this._pendingBet=Math.max(this._pendingBet-denom,0);this._syncBetInput();this._updateBetButton();this._updateRiskIndicator();this._renderPhasePanel()});this._on("btn-place-bet","click",()=>{const result=this.betting.placeBet(this._pendingBet);if(!result.ok){this._showError(result.error);return}this._advanceStreet()});this._on("btn-withdraw-bet","click",()=>{const input=document.getElementById("withdraw-input");const amount=parseInt(input?.value)||0;const result=this.betting.withdrawFromBank(amount);if(!result.ok){this._showError(result.error);return}this._pendingBet=0;this.render()});this._on("btn-check-preflop","click",()=>{this.betting.check();this._advanceStreet()});this._on("raise-input","input",e=>{this._pendingBet=parseInt(e.target.value)||this.betting.minBet;this._updateRiskIndicator()});this._on("btn-advance-street","click",()=>this._advanceStreet());this._on("btn-raise","click",()=>{const result=this.betting.raise(this._pendingBet);if(!result.ok){this._showError(result.error);return}this._advanceStreet()});this._on("btn-fold","click",()=>{this.betting.fold();this.dealer.fold();if(this._outOfEverything())return;this.render()});this._on("btn-to-cashout","click",()=>{if(this._outOfEverything())return;if(this.dome.reachedBottom){this._handleSessionOver(this.dome.reachBottom());return}this.state.phase="cashout";this.render()});this._onAll(".cashout-quick-btn","click",e=>{const input=document.getElementById("cashout-input");if(input)input.value=e.currentTarget.dataset.amount});this._on("btn-cashout-partial","click",()=>{const input=document.getElementById("cashout-input");const amount=parseInt(input?.value)||0;const result=this.betting.cashOutPartial(amount);if(!result.ok){this._showError(result.error);return}this.render()});this._on("btn-cashout-all","click",()=>{this.betting.cashOutAll();this.render()});this._onAll(".withdraw-quick-btn","click",e=>{const input=document.getElementById("withdraw-input");if(input)input.value=e.currentTarget.dataset.amount});this._on("btn-withdraw-partial","click",()=>{const input=document.getElementById("withdraw-input");const amount=parseInt(input?.value)||0;const result=this.betting.withdrawFromBank(amount);if(!result.ok){this._showError(result.error);return}this.render()});this._on("btn-withdraw-all","click",()=>{const result=this.betting.withdrawFromBank(this.state.bank);if(!result.ok){this._showError(result.error);return}this.render()});this._on("btn-next-round","click",()=>{const result=this.dome.startNextRound();if(result.bust||result.escaped){this._handleSessionOver(result);return}this._announce("depth",{depth:this.state.depth});this.render()});this._on("btn-escape","click",()=>this._handleEscape())}_advanceStreet(){this.dealer.advanceStreet();if(this.state.phase==="resolve"){this._lastResolution=this.dome.resolveHand();this.state.phase="resolve";const r=this._lastResolution;this._announce("hand",{won:r.beatDome,hand:r.handName,points:r.points,depth:this.state.depth})}this.render()}_outOfEverything(){if(this.state.chips>0||this.state.bank>0)return false;this._handleSessionOver(this.dome._bust("No chips and no bank remaining."));return true}_handleSessionOver(result){const panel=document.getElementById("ui-phase-panel");if(!panel)return;const escaped=result.escaped||this.state.escaped;const banner=result.bottom?DOME_DEEPER_IN_APP?"THE DOME GOES DEEPER":"YOU REACHED THE BOTTOM":escaped?"YOU ESCAPED THE DOME":"THE DOME CLAIMS YOU";const cls=escaped?"result-win":"result-loss";const finalScore=this.state.bank;const daily=this.state.daily;const over={score:finalScore,escaped:!!escaped,bottom:!!result.bottom,depth:this.state.depth,round:this.state.round,daily,note:""};if(daily){dailyDome.finish(daily,over);this._renderDailyButton()}const local=this._announce("runover",over);const isHigh=local&&!daily&&this.scoring.isHighScore(finalScore);panel.innerHTML=`
            <div class="phase-panel session-over-panel ${cls}">
                <div class="result-banner">${banner}</div>
                <div class="session-stats">
                    <div class="session-stat">
                        <span class="session-stat-label">FINAL SCORE</span>
                        <span class="session-stat-value">${finalScore.toLocaleString()}</span>
                    </div>
                    <div class="session-stat">
                        <span class="session-stat-label">ROUNDS SURVIVED</span>
                        <span class="session-stat-value">${this.state.round}</span>
                    </div>
                    <div class="session-stat">
                        <span class="session-stat-label">DEPTH REACHED</span>
                        <span class="session-stat-value">${this.state.depth} &middot; ${this.state.currentDepthLabel.label.toUpperCase()}</span>
                    </div>
                </div>
                <div class="result-flavor">"${result.flavor||""}"</div>
                ${result.bottom&&DOME_DEEPER_IN_APP?`<div class="result-meta result-app"><a href="${DOME_APP_URL}" target="_blank" rel="noopener">GET THE APP: ALL FIFTEEN DEPTHS</a></div>`:""}
                ${!local&&over.note?`<div class="result-meta board-note">${over.note}</div>`:""}

                ${isHigh?`
                <div class="high-score-entry">
                    <div class="phase-subtitle">★ NEW HIGH SCORE! ENTER INITIALS:</div>
                    <div class="bet-custom">
                        <input type="text" id="initials-input" maxlength="3"
                               placeholder="AAA"
                               style="text-transform:uppercase; width:100px; font-size:18px; text-align:center;">
                        <button id="btn-submit-score" class="action-btn primary">SUBMIT</button>
                    </div>
                </div>`:""}

                ${daily?`<div class="result-meta">TODAY'S DAILY DOME IS PLAYED. A NEW DEAL AT MIDNIGHT UTC.</div>`:""}

                <div class="phase-actions">
                    <button id="btn-new-session" class="action-btn primary" ${isHigh?'style="display:none"':""}>${daily?"NORMAL RUN":"PLAY AGAIN"}</button>
                    <button id="btn-view-scores" class="action-btn">${daily?"DAILY BOARD":"HIGH SCORES"}</button>
                </div>
            </div>
        `;if(isHigh){let submitted=false;const submitScore=async()=>{if(submitted)return;submitted=true;const input2=document.getElementById("initials-input");const initials=(input2?.value||"AAA").toUpperCase();await this.scoring.submitScore(initials,finalScore,this.state.round,escaped);this.scoring.displayHighScores();document.querySelector(".high-score-entry").innerHTML=`<div class="phase-subtitle" style="color:var(--yellow)">★ SCORE SAVED!</div>`;const playAgain=document.getElementById("btn-new-session");if(playAgain)playAgain.style.display=""};this._on("btn-submit-score","click",submitScore);const input=document.getElementById("initials-input");if(input){input.focus();input.addEventListener("input",e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z]/g,"")});input.addEventListener("keydown",e=>{if(e.key==="Enter")submitScore()})}}this._on("btn-new-session","click",()=>this._startSession());this._on("btn-view-scores","click",()=>{if(daily)this._openDailyBoard();else this._openHighScores()})}_handleEscape(){const result=this.dome.escape();this._handleSessionOver(result)}_announce(name,detail){if(typeof document.dispatchEvent!=="function"||typeof CustomEvent!=="function")return true;return document.dispatchEvent(new CustomEvent(`lavadome:${name}`,{detail,cancelable:true}))}_openHighScores(){const ask={note:""};if(this._announce("scores",ask)){this.scoring.displayHighScores()}else if(ask.note){const list=document.getElementById("highScoresList");if(list)list.innerHTML=`<div class="board-note">${ask.note}</div>`}else{return}document.getElementById("highScoresModal").classList.add("active")}_renderDailyButton(){const btn=document.getElementById("dailyBtn");if(!btn||typeof dailyDome==="undefined")return;const today=dailyDome.attempt();btn.textContent=!today?"Daily Dome":today.finished?`Daily Dome: ${today.score.toLocaleString()}`:"Daily Dome: played";btn.classList.toggle("played",!!today)}_pressDaily(){if(dailyDome.attempt())this._openDailyBoard();else this.showGameScreen(true)}_openDailyBoard(){const ask={note:""};if(!this._announce("dailyscores",ask)&&!ask.note)return;const today=dailyDome.attempt();const line=!today?`TODAY'S DAILY DOME IS NOT PLAYED YET.`:today.finished?`TODAY: ${today.score.toLocaleString()} BANKED AT DEPTH ${today.depth}.`:`TODAY'S DAILY DOME WAS STARTED AND LEFT UNFINISHED.`;const list=document.getElementById("highScoresList");if(list)list.innerHTML=`<div class="board-note">${line}</div>`+(ask.note?`<div class="board-note">${ask.note}</div>`:"");document.getElementById("highScoresModal").classList.add("active")}_set(id,value){const el=document.getElementById(id);if(el)el.textContent=value}_on(id,event,handler){const el=document.getElementById(id);if(el)el.addEventListener(event,handler)}_onAll(selector,event,handler){document.querySelectorAll(selector).forEach(el=>{el.addEventListener(event,handler)})}_updateBetButton(){const betBtn=document.getElementById("btn-place-bet");if(betBtn)betBtn.textContent=`BET ${this._pendingBet}`;const raiseBtn=document.getElementById("btn-raise");if(raiseBtn)raiseBtn.textContent=`RAISE ${this._pendingBet}`}_syncBetInput(){const input=document.getElementById("bet-input")||document.getElementById("raise-input");if(input)input.value=this._pendingBet}_updateRiskIndicator(){const el=document.getElementById("risk-indicator");if(el)el.innerHTML=this._riskBadge(this._pendingBet)}_riskBadge(amount){if(!amount)return"";const risk=this.betting.riskLevel(amount);return`<span class="risk-badge risk-${risk.level}">${risk.label}</span>`}_betDenoms(){if(!this._denoms){const shared=AdCards.DENOMS;const at=shared.findIndex(d=>d.value<10);this._denoms=[...shared.slice(0,at),{value:10,face:"#3a6fe0",label:"10",name:"Blue"},...shared.slice(at)]}return this._denoms}_betStacks(amount){const out=[];let left=amount;for(const d of this._betDenoms()){const count=Math.floor(left/d.value);if(count>0){out.push({denom:d,count});left-=count*d.value}}return out}_chipBreakdown(amount){if(!amount)return"";const stacks=this._betStacks(amount);return stacks.map(s=>{const label=s.denom.label;return s.count>1?`${label}×${s.count}`:`${label}`}).join(" + ")}_chipDenomRowsHTML(currentBet,maxBet){const inStack=new Map(this._betStacks(currentBet).map(s=>[s.denom.value,s.count]));return this._betDenoms().map(d=>{const count=inStack.get(d.value)||0;const canAdd=currentBet+d.value<=maxBet;const canRemove=currentBet>=d.value;return`
                <div class="chip-denom-row">
                    <span class="chip-denom-label" style="color:${d.face}">${d.label}</span>
                    <button class="chip-btn chip-minus${canRemove?"":" disabled"}" data-denom="${d.value}">−</button>
                    <span class="chip-denom-count">${count}</span>
                    <button class="chip-btn chip-plus${canAdd?"":" disabled"}" data-denom="${d.value}">+</button>
                </div>
            `}).join("")}_showError(message){const existing=document.getElementById("ui-error-toast");if(existing)existing.remove();const toast=document.createElement("div");toast.id="ui-error-toast";toast.className="error-toast";toast.textContent=message;document.getElementById("ui-phase-panel")?.appendChild(toast);setTimeout(()=>toast.remove(),2500)}_chipDisplay(amount){return amount.toLocaleString()}_buildGameScreenHTML(){const gameScreen=document.getElementById("gameScreen");if(!gameScreen)return;gameScreen.innerHTML=`
            <!-- Top bar -->
            <div class="header">
                <h1>TEXAS HOLD'EM LAVA DOME</h1>
                <div class="stats">
                    <div class="score-container">
                        <div class="score-label">Chips</div>
                        <div class="score" id="ui-chips">500</div>
                    </div>
                    <div class="score-container">
                        <div class="score-label">Bank</div>
                        <div class="score" id="ui-bank">0</div>
                    </div>
                    <div class="score-container">
                        <div class="score-label">Depth</div>
                        <div class="score" id="ui-depth">1/${DOME_LAST_DEPTH}</div>
                    </div>
                    <div class="score-container">
                        <div class="score-label">Ante</div>
                        <div class="score" id="ui-ante">10</div>
                    </div>
                </div>
            </div>

            <!-- Controls -->
            <div class="controls">
                <button id="newGame"><span class="lbl-long">New Game</span><span class="lbl-short">New</span></button>
                <button id="toggleInstructions"><span class="lbl-long">How to Play</span><span class="lbl-short">Rules</span></button>
                <button id="toggleHighScores"><span class="lbl-long">High Scores</span><span class="lbl-short">Scores</span></button>
                <button id="toggleCredits"><span class="lbl-long">Credits</span><span class="lbl-short">Credits</span></button>
                <button id="toggleMusic"><span class="lbl-long">Music: On</span><span class="lbl-short">Music</span></button>
                <button id="toggleDeck" hidden><span class="lbl-long">Deck</span><span class="lbl-short">Deck</span></button>
            </div>

            <!-- Depth bar -->
            <div class="depth-bar">
                <span class="depth-label" id="ui-depth-label">LITHOSPHERE</span>
                <span class="ante-warning" id="ui-ante-warning" style="display:none"></span>
            </div>

            <!-- Game area -->
            <div class="game-area">

                <!-- Left: community cards + phase panel (raised up) -->
                <div class="game-area-left">
                    <!-- Community cards -->
                    <div class="community-section">
                        <div class="section-label">COMMUNITY CARDS</div>
                        <div class="community-cards" id="ui-community-cards"></div>
                    </div>

                    <!-- Phase panel: changes each phase -->
                    <div id="ui-phase-panel"></div>
                </div>

                <!-- Right: chip stack + your hand (stacked) -->
                <div class="chip-display-area">
                    <div class="section-label">CHIP STACK</div>
                    <div id="chipDisplay" class="chip-display"></div>
                    <div class="chip-legend" id="chipLegend"></div>

                    <div class="hole-section">
                        <div class="section-label">YOUR HAND</div>
                        <div class="hole-cards" id="ui-hole-cards"></div>
                    </div>

                    <!-- Hand status bar -->
                    <div class="hand-status-bar" id="ui-hand-status"></div>
                </div>

            </div>
        `;this._attachGameControlListeners();if(typeof DeckChoice!=="undefined")DeckChoice.menu(document.getElementById("toggleDeck"))}_attachTopLevelListeners(){this._on("startGameBtn","click",()=>this.showGameScreen());if(typeof dailyDome!=="undefined"){this._on("dailyBtn","click",()=>this._pressDaily());this._renderDailyButton();document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")this._renderDailyButton()})}this._on("viewRulesBtn","click",()=>{document.getElementById("instructionsModal").classList.add("active")});this._on("viewScoresBtn","click",()=>{this._openHighScores()});this._on("viewCreditsBtn","click",()=>{const insert=document.getElementById("insertBack");if(insert)insert.scrollIntoView({behavior:"smooth"});else this._openCredits()});this._on("closeInstructions","click",()=>{document.getElementById("instructionsModal").classList.remove("active")});this._on("closeHighScores","click",()=>{document.getElementById("highScoresModal").classList.remove("active")});this._on("closeCredits","click",()=>this._closeCredits());document.querySelectorAll(".instructions-modal").forEach(modal=>{modal.addEventListener("click",e=>{if(e.target!==modal)return;if(modal.id==="creditsModal")this._closeCredits();else modal.classList.remove("active")})})}_openCredits(){const modal=document.getElementById("creditsModal");const sleeve=document.querySelector("#insertBack .sleeve");if(sleeve){const box=modal.querySelector(".instructions-content");box.insertBefore(sleeve,box.firstChild)}modal.classList.add("active")}_closeCredits(){const modal=document.getElementById("creditsModal");const sleeve=modal.querySelector(".sleeve");if(sleeve)document.getElementById("insertBack").appendChild(sleeve);modal.classList.remove("active")}_attachGameControlListeners(){this._on("newGame","click",()=>this._startSession());this._on("toggleInstructions","click",()=>{document.getElementById("instructionsModal").classList.add("active")});this._on("toggleHighScores","click",()=>{this._openHighScores()});this._on("toggleCredits","click",()=>this._openCredits());const musicBtn=document.getElementById("toggleMusic");if(typeof domeMusic==="undefined"){if(musicBtn)musicBtn.style.display="none";return}const label=()=>{if(!musicBtn)return;musicBtn.querySelector(".lbl-long").textContent=domeMusic.muted?"Music: Off":"Music: On";musicBtn.querySelector(".lbl-short").textContent=domeMusic.muted?"Muted":"Music"};label();this._on("toggleMusic","click",()=>{domeMusic.toggleMute();label()})}}
