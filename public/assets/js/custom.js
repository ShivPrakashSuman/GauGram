
var appStart = function () {
   var screenWidth = $(window).width();
   // handleThemeMode ================
   var handleThemeMode = function () {
      const body = document.body;
      const btn = document.getElementById("toggleBtn");
      const icon = btn.querySelector("i"); // Get the <i> inside the button
      let mode = localStorage.getItem("theme");

      if (!mode) {
         const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
         mode = prefersDark ? "dark" : "light";
      }

      function applyMode(mode) {
         body.classList.remove("light-mode", "dark-mode");
         body.classList.add(`${mode}-mode`);
         localStorage.setItem("theme", mode);

         // Update Font Awesome icon
         if (mode === "dark") {
            icon.classList.remove("fa-sun");
            icon.classList.add("fa-moon");
         } else {
            icon.classList.remove("fa-moon");
            icon.classList.add("fa-sun");
         }
      }

      applyMode(mode);

      btn.onclick = function () {
         const current = localStorage.getItem("theme") || "light";
         const newMode = current === "dark" ? "light" : "dark";
         applyMode(newMode);
      };
   };

   // handleStickyHeader ================
   var handleStickyHeader = function () {
      var navbar = $(".sticky-nav");
      var navbarOffset = navbar.offset().top;
      $(window).on("scroll", function () {
         var scrollTop = $(window).scrollTop();
         if (scrollTop > navbarOffset) {
            navbar.addClass("sticky-menu");
         } else {
            navbar.removeClass("sticky-menu");
         }
      });
   }
   // Marquee  =========================
   var handleMarquee = function () {
      const marquees = document.querySelectorAll('.mrq-loop');
      marquees.forEach(marquee => {
         const ul = marquee.querySelector('ul');
         if (ul) {
            ul.innerHTML += ul.innerHTML;
            let direction = marquee.getAttribute("direction") || "left";
            let baseSpeed = marquee.getAttribute("scrollamount") || "20";
            let speed = window.innerWidth <= 768 ? baseSpeed * 4 : baseSpeed;
            let duration = `${100 / speed * 10}s`;
            let animationName = direction === "right" ? "marquee-right" : "marquee-left";
            ul.style.animation = `${animationName} ${duration} linear infinite`;
         }
      });
   };

   // handle Mobile Menu  ==============
   function handleMobileMenuCommon() {
      const mobileFooter = document.querySelector('.mobile-footer');

      if (!mobileFooter || window.innerWidth >= 991) return;

      // Activate menu item on click
      const listItems = document.querySelectorAll(".listWrap .list");
      listItems.forEach((item) => {
         item.addEventListener("click", function () {
            listItems.forEach(i => i.classList.remove("active"));
            this.classList.add("active");
         });
      });

      // Scroll direction logic
      let topScrolling = window.scrollY || document.documentElement.scrollTop;
      let topDirection = 0;
      window.addEventListener("scroll", function () {
         const currentScroll = window.scrollY || document.documentElement.scrollTop;
         const direction = currentScroll > topScrolling ? 2 : (currentScroll < topScrolling ? 1 : topDirection);

         if (direction !== topDirection) {
            if (direction === 2 && currentScroll > 52) {
               mobileFooter.style.bottom = '-105px';
            } else if (direction === 1) {
               mobileFooter.style.bottom = '0px';
            }
            topDirection = direction;
         }
         topScrolling = currentScroll;
      });
   }

   // handle Header Menu ============
   var handleHeaderMenu = function () {
      if (screenWidth <= 991) {
         var menuObj;
         jQuery('.navbar-nav > li > a, .sub-menu > li > a, .navbar-nav > li > a > i, .sub-menu > li > a > i')
            .unbind()
            .on({
               click: function (e) {
                  menuObj = jQuery(this);
                  handleMenus(e, menuObj);
               },
               keypress: function (e) {
                  if (e.key !== 'Enter') {
                     return false;
                  }
                  menuObj = jQuery(this);
                  handleMenus(e, menuObj);
               },
            });
         jQuery('.tabindex').attr("tabindex", "0");

         function handleMenus(e, menuObj) {
            if (menuObj.parent('li').has('ul').length > 0) {
               e.preventDefault();

               menuObj.next('.sub-menu, .mega-menu').slideDown();
               menuObj.parent('li').siblings('li').children('.sub-menu, .mega-menu').slideUp();
            }
            if (menuObj.parent().hasClass('open')) {
               menuObj.parent('li').children('.sub-menu, .mega-menu').slideUp('slow', function () {
                  menuObj.parent().removeClass('open');
               });
            } else {
               if (menuObj.hasClass('sub-menu')) {
                  menuObj.parent().addClass('open');
               } else {
                  menuObj.parent().parent().find('li').removeClass('open');
                  menuObj.parent().addClass('open');
               }
            }
         }
      } else {
         jQuery('.tabindex').removeAttr("tabindex");
      }
   }

   // handleMainSlider  ==============
   var handleMainSlider = function () {
      if (document.querySelector('.banner-slider')) {
         var swiper = new Swiper(".banner-slider", {
            slidesPerView: 1,
            spaceBetween: 0,
            loop: true,
            speed: 5000,
            autoplay: {
               delay: 0,
               disableOnInteraction: true,
               waitForTransition: false,
            }
         });
      }
   }

   // handle Best Food  ==============
   var handleBestFoodSlider = function () {
      if (jQuery('.popular-food-slider').length > 0) {
         jQuery(document).ready(function ($) {
            $(".popular-food-slider").owlCarousel({
               items: 4,
               loop: false,
               margin: 10,
               autoplay: true,
               autoplayTimeout: 5000,
               autoplayHoverPause: true,
               smartSpeed: 1000,
               nav: false,
               dots: false,
               autoHeight: true,
               animateOut: "fadeOut",
               animateIn: "fadeIn",
               navText: ["<i class='fa fa-chevron-left'></i>", "<i class='fa fa-chevron-right'></i>"],
               responsive: {
                  0: {
                     items: 2
                  },
                  768: {
                     items: 3
                  },
                  991: {
                     items: 4,
                     margin: 30
                  }
               }
            });
         });
      }
   }

   // handle Team  ==============
   var handleTeamSlider = function () {
      if (jQuery('.team-slider').length > 0) {
         jQuery(document).ready(function ($) {
            $(".team-slider").owlCarousel({
               items: 4,
               loop: false,
               margin: 10,
               autoplay: true,
               autoplayTimeout: 5000,
               autoplayHoverPause: true,
               smartSpeed: 1000,
               nav: false,
               dots: false,
               autoHeight: true,
               animateOut: "fadeOut",
               animateIn: "fadeIn",
               navText: ["<i class='fa fa-chevron-left'></i>", "<i class='fa fa-chevron-right'></i>"],
               responsive: {
                  0: {
                     items: 2
                  },
                  768: {
                     items: 3
                  },
                  991: {
                     margin: 30,
                     items: 4
                  }
               }
            });
         });
      }
   }

   // handle Testimonial  ==============
   var handleTestimonialSlider = function () {
      if (jQuery('.testimonial-slider').length > 0) {
         jQuery(document).ready(function ($) {
            const $feedbackSlider = $('.testimonial-slider');

            if ($feedbackSlider.length) {
               $feedbackSlider.owlCarousel({
                  items: 1,
                  nav: true,
                  dots: true,
                  autoplay: false,
                  loop: true,
                  mouseDrag: true,
                  touchDrag: true,
                  navText: [
                     '<i class="fa fa-long-arrow-left"></i>',
                     '<i class="fa fa-long-arrow-right"></i>'
                  ],
                  responsive: {
                     // viewport >= 767px
                     767: {
                        nav: true,
                        dots: false
                     }
                  }
               });

               $feedbackSlider.on('translate.owl.carousel', function () {
                  $('.testimonial-item h3')
                     .removeClass('animated fadeIn')
                     .css('opacity', '0');

                  $('.testimonial-item img, .testimonial-thumb img, .customer-rating')
                     .removeClass('animated zoomIn')
                     .css('opacity', '0');
               });

               $feedbackSlider.on('translated.owl.carousel', function () {
                  $('.testimonial-item h3')
                     .addClass('animated fadeIn')
                     .css('opacity', '1');

                  $('.testimonial-item img, .testimonial-thumb img, .customer-rating')
                     .addClass('animated zoomIn')
                     .css('opacity', '1');
               });

               $feedbackSlider.on('changed.owl.carousel', function (property) {
                  const current = property.item.index;

                  const prevThumb = $(property.target)
                     .find('.owl-item')
                     .eq(current)
                     .prev()
                     .find('img')
                     .attr('src');

                  const nextThumb = $(property.target)
                     .find('.owl-item')
                     .eq(current)
                     .next()
                     .find('img')
                     .attr('src');

                  const prevRating = $(property.target)
                     .find('.owl-item')
                     .eq(current)
                     .prev()
                     .find('span')
                     .attr('data-rating');

                  const nextRating = $(property.target)
                     .find('.owl-item')
                     .eq(current)
                     .next()
                     .find('span')
                     .attr('data-rating');

                  $('.thumb-prev').find('img').attr('src', prevThumb);
                  $('.thumb-next').find('img').attr('src', nextThumb);

                  $('.thumb-prev')
                     .find('span')
                     .next()
                     .html(prevRating + '<i class="fa fa-star"></i>');

                  $('.thumb-next')
                     .find('span')
                     .next()
                     .html(nextRating + '<i class="fa fa-star"></i>');
               });

               $('.thumb-next').on('click', function (e) {
                  e.preventDefault();

                  $feedbackSlider.trigger('next.owl.carousel', [300]);
               });

               $('.thumb-prev').on('click', function (e) {
                  e.preventDefault();

                  $feedbackSlider.trigger('prev.owl.carousel', [300]);
               });
            }
         });
      }
   }

   // handle Blog Post  ============
   var handleBlogPostCarousel = function () {
      if (jQuery('.post-carousel').length > 0) {
         jQuery(document).ready(function ($) {
            $(".post-carousel").owlCarousel({
               loop: true,
               margin: 25,
               stagePadding: 2,
               nav: false,
               dots: false,
               autoplay: true,
               autoHeight: false,
               autoplayTimeout: 3000,
               responsive: {
                  0: { items: 1 },
                  768: { items: 2 },
                  991: { items: 3 }
               }
            });
         });
      }
   }

   // handle Box Hover =============
   var handleBoxHover = function () {
      const boxHover = document.querySelectorAll('.box-hover');
      if (boxHover) {
         boxHover.forEach(function (element) {
            element.addEventListener('mouseenter', function () {
               const selector = element.parentElement.parentElement;
               selector.querySelectorAll('.box-hover').forEach(function (element) {
                  element.classList.remove('active');
               });
               element.classList.add('active');
            });
         });
      }
   }

   // handle Masonry Filter  ============
   var handleMasonryFilter = function () {
      jQuery(document).ready(function ($) {
         $('#menuFilter').mixItUp({
            animation: {
               effects: 'fade rotateX(180deg)',
               duration: 600,
               easing: 'ease-in-out'
            }
         });
      });
   };

   // handle History  ==============
   var handleHistorySlider = function () {
      if (jQuery('.history-slider').length > 0) {
         jQuery(document).ready(function ($) {
            var $slider = $(".history-slider");
            $slider.owlCarousel({
               items: 1,
               loop: false,
               margin: 10,
               autoplay: false,
               smartSpeed: 1000,
               nav: false,
               dots: false,
               autoHeight: true,
               animateOut: "fadeOut",
               animateIn: "fadeIn",
            });

            // Add click handler for thumb items
            $(".history-slider-thumb li").on("click", function () {
               var index = $(this).index();

               // Navigate carousel
               $slider.trigger('to.owl.carousel', [index, 1000]);

               // Update active class
               $(".history-slider-thumb li").removeClass("active");
               $(this).addClass("active");
            });
         });
      }
   }

   // handle Counter  ==============
   var handleCounter = function () {
      // Active Odometer Counter 
      setTimeout(function () {
         jQuery('.odometer').each(function () {
            var countNumber = jQuery(this).attr("data-count");
            this.innerHTML = countNumber;
            $(this).fadeIn("slow");
         });
      }, 1000);
   }

   // handle Category  ==============
   var handleCategorySlider = function () {
      if (jQuery('.category-slider').length > 0) {
         jQuery(document).ready(function ($) {
            var item = $('.category-slider').attr('data-items') ? $('.category-slider').attr('data-items') : 7;
            $(".category-slider").owlCarousel({
               items: 3,
               loop: true,
               margin: 5,
               autoplay: true,
               center: true,
               autoplayTimeout: 5000,
               autoplayHoverPause: true,
               smartSpeed: 1000,
               nav: false,
               dots: false,
               autoHeight: true,
               animateOut: "fadeOut",
               animateIn: "fadeIn",
               navText: ["<i class='fa fa-chevron-left'></i>", "<i class='fa fa-chevron-right'></i>"],
               responsive: {
                  768: {
                     margin: 10,
                     items: 5
                  },
                  991: {
                     margin: 10,
                     items: item
                  }
               }
            });
         });
      }
   }

   // handle Partner Slider  ==============
   var handlePartnerSlider = function () {
      if (jQuery('.partner-slider').length > 0) {
         jQuery(document).ready(function ($) {
            $(".partner-slider").owlCarousel({
               items: 4,
               loop: true,
               margin: 10,
               autoplay: true,
               autoplayTimeout: 5000,
               autoplayHoverPause: true,
               smartSpeed: 1000,
               nav: false,
               dots: false,
               autoHeight: true,
               animateOut: "fadeOut",
               animateIn: "fadeIn",
               navText: ["<i class='fa fa-chevron-left'></i>", "<i class='fa fa-chevron-right'></i>"],
               responsive: {
                  0: {
                     items: 2
                  },
                  768: {
                     items: 3
                  },
                  991: {
                     margin: 30,
                     items: 4
                  }
               }
            });
         });
      }
   }

   // handle Food-Deals Slider  ==============
   var handleFoodDealsSlider = function () {
      if (jQuery('.food-deals-slider').length > 0) {
         jQuery(document).ready(function ($) {
            $(".food-deals-slider").owlCarousel({
               items: 1,
               loop: true,
               margin: 10,
               autoplay: true,
               autoplayTimeout: 5000,
               autoplayHoverPause: true,
               smartSpeed: 1000,
               nav: false,
               dots: false,
               autoHeight: true,
               navText: ["<i class='fa fa-chevron-left'></i>", "<i class='fa fa-chevron-right'></i>"]
            });
         });
      }
   }

   // Section Title Animation  ============
   const sectionTitleAnimation = () => {
      const sections = document.querySelectorAll('.title-area h1.title');

      sections.forEach(el => {
         const text = el.textContent.trim();
         el.innerHTML = '';

         [...text].forEach((char, i) => {
            const span = document.createElement('span');
            span.innerHTML = char === ' ' ? '&nbsp;' : char;
            span.style.animationDelay = `${i * 0.05}s`;
            el.appendChild(span);
         });
      });

      // Intersection Observer to trigger animation on scroll
      const observer = new IntersectionObserver(entries => {
         entries.forEach(entry => {
            if (entry.isIntersecting) {
               entry.target.classList.add('active');
               observer.unobserve(entry.target); // sirf ek baar chale
            }
         });
      }, { threshold: 0.4 });

      document.querySelectorAll('.title-area h1.title').forEach(section => {
         observer.observe(section);
      });
   };

   // Delivery location  ================
   var handleDeliveryLocation = function () {
      const input = document.getElementById("locationInput");
      const tagList = document.getElementById("tagList");
      if (!input || !tagList) return;
      input.addEventListener("keydown", function (e) {
         if (e.key === "Enter") {
            e.preventDefault();
            const value = input.value.trim();
            if (value === "") return;

            // 🔥 Check duplicate (case-insensitive)
            const existingTags = tagList.querySelectorAll(".cancel-tag");
            for (let tag of existingTags) {
               if (tag.textContent.toLowerCase() === value.toLowerCase()) {
                  input.value = "";
                  return;
               }
            }
            const li = document.createElement("li");
            li.innerHTML = `<a href="#" class="tag-title cancel-tag">${value}</a>`;
            tagList.appendChild(li);
            input.value = "";
         }
      });
      tagList.addEventListener("click", function (e) {
         if (e.target.classList.contains("cancel-tag")) {
            e.preventDefault();
            e.target.parentElement.remove();
         }
      });
   };




   // Select2 Initialization  ===============
   var handleSelect2 = function () {
      if ($('.select2').length > 0) {
         $(".select2").select2();
      }
   };

   /* Function ============ */
   return {
      init: function () {
         handleThemeMode();
         handleStickyHeader();
         handleMarquee();
         handleHeaderMenu();
         handleMainSlider();
         handleBestFoodSlider();
         handleTeamSlider();
         handleTestimonialSlider();
         handleBlogPostCarousel();
         handleBoxHover();
         handleMobileMenuCommon();
         handleMasonryFilter();
         splitContainerInHalves();
         handleHistorySlider();
         handleCategorySlider();
         handlePartnerSlider();
         handleFoodDealsSlider();
         sectionTitleAnimation();
         handleSelect2();
         handleDeliveryLocation();
      },

      load: function () {

      },

      resize: function () {
         screenWidth = $(window).width();
         handleHeaderMenu();
      },
      scroll: function () {
         handleCounter();
         setTimeout(() => {
            handleMobileMenuCommon();
         }, 0)
      }
   }
}();

/* Document.ready Start */
document.addEventListener('DOMContentLoaded', function () {
   appStart.init();
});
/* Document.ready END */

/* Window Load START */
window.addEventListener('load', function () {
   appStart.load();

});
/* Window Load END */

/* Window Resize START */
window.addEventListener('resize', function () {
   appStart.resize();
});
/*  Window Resize END */

/* Window Scroll START */
window.addEventListener("scroll", function () {
   appStart.scroll();
});
/*  Window Scroll END */

function splitContainerInHalves() {
   const containers = document.querySelectorAll(".food-menu-wrap");
   containers.forEach(container => {
      const items = Array.from(container.children);
      const half = Math.ceil(items.length / 2);

      const part1 = document.createElement("div");
      part1.className = "half-wrap-1";

      const part2 = document.createElement("div");
      part2.className = "half-wrap-2";

      items.forEach((item, index) => {
         (index < half ? part1 : part2).appendChild(item);
      });

      // Clear original content and append split halves
      container.innerHTML = "";
      container.appendChild(part1);
      container.appendChild(part2);
   });
}

document.addEventListener("DOMContentLoaded", function () {
   const categoryBtn = document.getElementById("category");
   const navMenu = document.querySelector(".main-navigation");

   categoryBtn.addEventListener("click", function () {
      navMenu.classList.toggle("show");
   });
});