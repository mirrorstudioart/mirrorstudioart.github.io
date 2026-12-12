(function () {
  var track = document.querySelector('.lm-track');
  if (!track) return;

  function loadMotion() {
    var points = document.createElement('script');
    points.src = 'assets/logo-pts.js';
    points.onload = function () {
      var motion = document.createElement('script');
      motion.src = 'assets/logo-motion.js';
      motion.onerror = function () { console.error('Unable to load the logo animation.'); };
      document.head.appendChild(motion);
    };
    points.onerror = function () { console.error('Unable to load the logo animation data.'); };
    document.head.appendChild(points);
  }

  if (!('IntersectionObserver' in window)) {
    loadMotion();
    return;
  }

  var observer = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    observer.disconnect();
    loadMotion();
  }, { rootMargin: '500px 0px' });
  observer.observe(track);
})();
