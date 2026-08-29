<div class="mazemod-player" id="mazemod-player" data-style-base-url="<?php echo $sf_request->getRelativeUrlRoot() ?>/tracks/">

  <audio data-role="audio" preload="auto"></audio>

  <div class="mp-main">

    <div class="mp-controls">
      <button type="button" class="mp-btn" data-action="prev" aria-label="Previous">&#9664;</button>
      <button type="button" class="mp-btn" data-action="play" aria-label="Play">&#9654;</button>
      <button type="button" class="mp-btn" data-action="stop" aria-label="Stop">&#9632;</button>
      <button type="button" class="mp-btn" data-action="next" aria-label="Next">&#9654;&#9654;</button>
    </div>

    <div class="mp-onair">on air</div>

    <div class="mp-bar mp-bar-load">
      <div class="mp-bar-fill" data-role="loadbar"></div>
    </div>

    <div class="mp-bar mp-bar-progress">
      <div class="mp-bar-fill" data-role="progressbar"></div>
      <div class="mp-title-clip">
        <div class="mp-title" data-role="title">PRESS PLAY ON TAPE</div>
      </div>
    </div>

  </div>

  <div class="mp-styles">
    <?php foreach (array('random', 'acid', 'bass', 'chip') as $style): ?>
      <button type="button" class="mp-style" data-style="<?php echo $style ?>"><?php echo $style ?></button>
    <?php endforeach; ?>
  </div>

</div>
