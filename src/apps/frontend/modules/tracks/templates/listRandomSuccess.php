<?php
/**
 * Displays playlist as JSON.
 *
 * @actionparam   array    $playlist
 */
?>
<?php include_partial('tracks/list.json', array('playlist' => $playlist));
