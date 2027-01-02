// opening-page: the page a game can open on, and attract mode for a title nobody is at
var el = document.getElementById('output-content');
el.innerHTML = '';

// A re-run starts again, so switch off the last run's attract mode.
if (window.__openingDemo) window.__openingDemo.stop();

var box = document.createElement('div');
box.style.cssText = 'padding:1rem;color:#9d99b5;font-size:13px;';
el.appendChild(box);

var info = document.createElement('p');
info.style.cssText = 'margin:0 0 1rem;';
info.textContent = 'The page covers the whole window for 2.7 seconds. Any key, '
  + 'click or tap ends it early, and never reaches the game underneath.';
box.appendChild(info);

function button(text, color) {
  var b = document.createElement('button');
  b.textContent = text;
  b.style.cssText = 'margin:0 1rem 1rem 0;padding:.6rem 1.2rem;font-size:15px;'
    + 'background:' + color + ';color:#fff;border:none;border-radius:6px;cursor:pointer;';
  box.appendChild(b);
  return b;
}

// A game calls this once as it starts, and leaves `often` at 'day' so a
// player sees the page once a day. 'always' is for showing it off here.
function play() {
  var opening = AdOpening.showOpening({ game: 'playground', often: 'always' });
  console.log('Shown:', opening.shown);
}
button('Play it again', '#196cf4').addEventListener('click', play);

var hint = document.createElement('p');
hint.style.cssText = 'margin:0;';
hint.textContent = 'With attract mode on, leave everything alone for five seconds '
  + 'and the page plays by itself. With reduced motion set, it never does.';

// Attract mode plays the same page when the title has been left alone. It is
// off until you ask for it here, so it does not play while you read the code.
var attract = null;
var attractBtn = button('Turn on attract mode', '#555');
box.appendChild(hint);
function stopAttract() {
  if (attract) attract.stop();
  attract = null;
}
attractBtn.addEventListener('click', function () {
  if (attract) {
    stopAttract();
  } else {
    attract = AdOpening.attractMode({
      // The "title screen" here is this box.
      atTitle: function () { return box.isConnected; },
      wait: 5,   // seconds; a game would keep the default, 30
    });
  }
  attractBtn.textContent = attract ? 'Turn off attract mode' : 'Turn on attract mode';
});

window.__openingDemo = { stop: stopAttract };
play();
