let mulberrySelectors = {
    pdpForm: '.product-form',
    elementToAppendTo: '.product-form__rug-upsell'
}


async function getCart() {
  resp = await fetch('/cart.json')
  cart = await resp.json()
  return cart
}


async function refreshCart() {
  //need to call refreshCart function in here if ajax
  cart = await getCart()
  item_count = cart.item_count
  currency = cart.currency
  total_price = cart.total_price / 100.0
  
  var formatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
  });

  formatted_price = formatter.format(total_price).replace(",","");
  $("#TotalPrice").text(formatted_price)
  $(".cart-link__count").text(item_count)
  $(".sidecart__title").find('span').text(" (" + item_count + ")")
  // Update cart widget info and render 
  updateCartWidgetInfoAndRender(true)
}

function getCurrentlySelectedVariant(variants) {
  options = []
  $(".option-select__label.is-selected").each(function(idx, obj){
    options.push($(obj).find('input').val())
  })
  variantTitle = options.join(" / ")
  selectedVariant = variants.find(i => i.title == variantTitle)
  window.mulberryShop.selectedVariantId = selectedVariant.id
  return selectedVariant
}

async function setupCustomVariantChange() {
  // something to get product Info
  $(".product-form__options").on('change', async function() {
    productInfo = undefined
    variantChangeEvent = new CustomEvent("mulberry-shopify:variant-change", {detail: productInfo})
    document.dispatchEvent(variantChangeEvent)
  })
}

async function updateCartWidgetInfo(fetchCart=false) {
  if(fetchCart) {
    cart = await getCart()
    if(cart.item_count == 0) {
      return
    }
  }
  // our function to add <warranty-details> and variant id 
  $("warranty-details").each(function(idx, item){$(item).remove()})
  document.querySelectorAll(".cart-line-item").forEach(function(item){
    titleElement = $(item).find(".cart-line-item__product-title")
    variantId = titleElement.attr('href').split("variant=")[1]
    item.setAttribute('data-mulberry-variant-id', variantId)
    if(titleElement.text().includes('Mulberry Protection')) {
      item.setAttribute('style', 'display: none;')
    }
    else {
      item.setAttribute('style', '')
    }
    var $newWarrantyDetails = $("<warranty-details/>").attr('data-variant-id', variantId)
    var $newSpan = $("<span/>")
    $newSpan.css({'line-height': '1rem'})
    $newSpan.append($newWarrantyDetails)
    $newSpan.insertBefore($(item).find('.cart-line-item__actions'))
  }) 
}

async function updateCartWidgetInfoAndRender(init=false, getCart=false) {
  updateCartWidgetInfo(getCart)
  if(init) {
    await mulberryShop.cart.init()
    mulberryShop.cart.render()
  }
  else {
    mulberryShop.cart.render()
  }
}


document.addEventListener("mulberry-shopify:loaded", function() {
  mulberryPdpInit()
  removeAndSyncWarranties()
  updateCartWidgetInfoAndRender(init=true, true)
})

async function mulberryPdpInit() {

  HAS_MODAL = mulberry.core.settings.has_modal
  HAS_INLINE = mulberry.core.settings.has_inline
  HAS_CART = true
  if(window.location.pathname.indexOf("/products/") === -1) {
    return
  }

  if(!HAS_MODAL && !HAS_INLINE && !HAS_CART) {
    return
  }
  
  setupAjaxListeners()

  

  setupCustomVariantChange()
  if(HAS_INLINE){
    let mulberryDiv = document.createElement('div')
    mulberryDiv.classList.add('mulberry-inline-container')
    $(mulberrySelectors.elementToAppendTo).append(mulberryDiv)
  }
  
  let response = await mulberryShop.getProductData(mulberryShop.getProductUrl())
  let product = response.product;
  let selectedVariant = getCurrentlySelectedVariant(product.variants)
  const offers = await mulberry.core.getWarrantyOffer({
      id: selectedVariant.id,
      title: product.title,
      price: selectedVariant.price,
      detail: product
  })
  
  if(offers.length === 0){
    document.addEventListener("shopify:cart-add", function() {
      setTimeout(function(){ mulberryShop.cart.render() }, 650);
    })
    return
  }

  const { settings } = mulberry.core;
  let selectedOffer;
  if(HAS_INLINE){
    window.pdpInline = await mulberry.inline.init({
        offers: offers, 
        settings: mulberry.core.settings,
        selector: '.mulberry-inline-container',
        onWarrantyToggle: async (warranty) => {
          mulberry.inline.isSelected = warranty.isSelected
          if(warranty.isSelected) {
            selectedOffer = warranty.offer
          }
          else {
            selectedOffer = null
          }
        }
      })
  }
  if(HAS_MODAL){
    window.pdpModal = await mulberry.modal.init({
        offers: offers, 
        settings: mulberry.core.settings,
        onWarrantySelect: async (warranty) => {
          const result = await mulberryShop.getWarrantyVariant(warranty);
          await mulberryShop.addWarrantyToCart(result.shopify_variant_id, product, warranty);
          mulberry.modal.close();
          removeAndSyncWarranties()
        },
        onWarrantyDecline: () => {
          mulberry.modal.close();
          removeAndSyncWarranties()
        }
      })
  }


  document.addEventListener('mulberry-shopify:variant-change', async function(e) {
    selectedVariant = getCurrentlySelectedVariant(product.variants)
    //selectedVariant = product.variants.find(i => i.id == e.detail.variantId)
    const offers = await mulberry.core.getWarrantyOffer({
      id: selectedVariant.id,
      title: product.title,
      price: selectedVariant.price,
      detail: product
    })
    
    if(HAS_INLINE){
      window.pdpInline.updateOffer(offers);
    }
    if(HAS_MODAL) {
      window.pdpModal.updateOffer(offers)
    }

  });
  
  $pdpForm = $(mulberrySelectors.pdpForm)
  $pdpForm.submit(async function(e){
    if(HAS_INLINE && selectedOffer) {
      e.preventDefault()
      window.pdpInline.deselectOffer()
      selectedOffer = null
      setTimeout(async function(){
       const result = await mulberryShop.getWarrantyVariant(selectedOffer);
       await mulberryShop.addWarrantyToCart(result.shopify_variant_id, product, selectedOffer);
       removeAndSyncWarranties()
       selectedOffer = null
      }, 250)
      $pdpForm.submit()
      return
    }

    else if(HAS_MODAL) {
      //e.preventDefault()
      window.pdpModal.open()
    }
  })
}









function setupAjaxListeners() {
    // Set up listeners to fire the pixel if/when the user peforms specific actions that trigger ajax requests.
    // Since we cant create globals we test for the XMLHttpRequest overwrite
    if (typeof XMLHttpRequest.prototype.mbOpen === 'undefined') {
        // We mock fetch() in order to determine if we should mock then() as well
        var mbFetch = fetch;
        fetch = function() {
            var url = arguments[0];
            var body = '';
            if ((arguments.length > 1) && (typeof arguments[1].body !== 'undefined'))
            {
                body = arguments[1].body;
            }
            var promise = mbFetch.apply(this,arguments);
            if (url && url.indexOf('cart/change') !== -1) {
                //If its a product being added to cart we add a function to track it
                promise = promise.then(function (response) {
                    if (response.ok) {
                        //trackAjaxAddToCart(body, response.clone().json());
                    }
                    return response;
                });
            }
            return promise;
        };
    }
    if (typeof XMLHttpRequest.prototype.mbOpen === 'undefined') {
        // We mock the XMLHttpRequest open method in order to determine if we should mock the send method
        XMLHttpRequest.prototype.mbOpen = XMLHttpRequest.prototype.open;
        XMLHttpRequest.prototype.open = function () {
            var url = arguments[1];
            if (url && ( (url.includes('cart/change')) || (url.includes('cart/add')) || (url.includes('cart/update')) )) {
                // We mock the instance's send method if the request is to the "add to the cart" url.
                this.mbSend = this.send;
                this.send = function (value) {
                    try {
                        if (value) {
                            var self = this; // The xhttp request object

                            var trackOnSuccess = function () {
                                if (self.readyState === 4 && self.status === 200) {
                                  if(self.responseURL.includes('cart/add')){
                                    addCustomEvent = new CustomEvent("shopify:cart-add")
                                    document.dispatchEvent(addCustomEvent)
                                  }
                                  if(self.responseURL.includes('cart/change')) {
                                    changeCustomEvent = new CustomEvent("shopify:cart-change")
                                    document.dispatchEvent(changeCustomEvent)
                                  }
                                  if(self.responseURL.includes('cart/update')) {
                                    updateCustomEvent = new CustomEvent("shopify:cart-update")
                                    document.dispatchEvent(updateCustomEvent)
                                  }
                                }
                            };

                            if (typeof self.addEventListener !== 'undefined') {
                                self.addEventListener('readystatechange', trackOnSuccess);
                            } else {
                                if (typeof self.onreadystatechange !== 'undefined' && self.onreadystatechange !== null) {
                                    // If the xhttp object already has an onreadystatechange callback, make sure we preserve it.
                                    self.mbOnreadystatechange = self.onreadystatechange;
                                    self.onreadystatechange = function () {
                                        self.mbOnreadystatechange();
                                        trackOnSuccess();
                                    };
                                } else {
                                  // If there is no onreadystatechange callback, we can safely set it.
                                  self.onreadystatechange = trackOnSuccess;
                                }
                            }
                        }
                    } catch(e) {
                        // if something goes wrong tracking the addToCart,
                        // we just ignore it and prevent the website from breaking.
                        console.log(e);
                    }
                    this.mbSend(value);
                };
            }
            this.mbOpen.apply(this, arguments);
        };
    }
}

async function removeAndSyncWarranties(reload=false) {
  await fetch('/cart.js', {
      credentials: 'same-origin',
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest' // This is needed as currently there is a bug in Shopify that assumes this header
      }
    }).then(function (cart) {
      cart.json().then(function (firstCart) {
        mulberryShop.removeDetachedWarranty(firstCart)// Remove Warranties First 
        .then(newCart => {
          mulberryShop.cart.syncQuantities(newCart)// Sync Quantities Second 
          .then(content => {
            if(reload){
              window.location.reload()
            }
            else {
              setTimeout(function() {
               updateCartWidgetInfo(true)
               refreshCart() 
              }, 500)
            }
          })
        })
      });
    })
}



document.addEventListener('shopify:cart-update', async function() {
  await removeAndSyncWarranties()
  updateCartWidgetInfoAndRender(init=false)
})

document.addEventListener('mulberry-shopify:warranty-added', async function() {
  removeAndSyncWarranties()
})