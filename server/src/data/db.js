const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_FILE = path.join(__dirname, 'loki_db.json');

// Initial seed data
const initialData = () => {
  const salt = bcrypt.genSaltSync(10);
  const hash = (pass) => bcrypt.hashSync(pass, salt);

  return {
    categories: [
      {
            "id": "cat_plumbing",
            "name": "Plumbing Services",
            "icon": "wrench",
            "color": "#2563EB",
            "description": "Pipe leakages, tap repairs, motor installation & fittings",
            "servicesCount": 8,
            "active": true,
            "requiredDocuments": [
                  "aadhaar",
                  "tools_photo"
            ],
            "subCategories": [
                  {
                        "id": "sub_tap_repair",
                        "name": "Taps, Shower & Valves",
                        "description": "Fix leaks, new fittings, washbasin pipe fix",
                        "hasChildCategories": false,
                        "duration": "30 mins",
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 99,
                              "3_months": 299,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/plumbing_tap.png"
                  },
                  {
                        "id": "sub_tank_service",
                        "name": "Water Tank & Pump Motors",
                        "description": "Underground sump, overhead tank & motor servicing",
                        "hasChildCategories": true,
                        "childCategories": [
                              {
                                    "id": "ch_tank_clean",
                                    "name": "Overhead Tank 5-Stage Chemical Wash",
                                    "duration": "90 mins",
                                    "description": "High pressure mud suction & UV disinfection"
                              },
                              {
                                    "id": "ch_motor_install",
                                    "name": "Submersible Pump Installation",
                                    "duration": "60 mins",
                                    "description": "Starter box connection & pipeline wiring"
                              }
                        ],
                        "subscriptionPlans": {
                              "1_month": 219,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/plumbing_tap.png"
                  }
            ],
            "iconUrl": "http://localhost:5000/uploads/categories/plumbing_tap.png",
            "businessType": "service"
      },
      {
            "id": "cat_electrical",
            "name": "Electricians",
            "icon": "zap",
            "color": "#F59E0B",
            "description": "Short circuits, wiring, switchboard, fan & inverter works",
            "servicesCount": 10,
            "active": true,
            "requiredDocuments": [
                  "aadhaar",
                  "wireman_license"
            ],
            "subCategories": [
                  {
                        "id": "sub_wiring",
                        "name": "Switchboard & Short Circuits",
                        "description": "MCB tripping, internal wall short circuits, new points",
                        "hasChildCategories": false,
                        "duration": "25 mins",
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 219,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/electrician_bolt.png"
                  },
                  {
                        "id": "sub_fan_inverter",
                        "name": "Fans & Inverter Setup",
                        "description": "Ceiling fans, exhaust fans & backup inverter wiring",
                        "hasChildCategories": true,
                        "childCategories": [
                              {
                                    "id": "ch_ceiling_fan",
                                    "name": "Ceiling Fan Installation / Rewind",
                                    "duration": "30 mins",
                                    "description": "Regulator & capacitor replacement"
                              },
                              {
                                    "id": "ch_inverter",
                                    "name": "Heavy Duty Inverter Setup",
                                    "duration": "60 mins",
                                    "description": "Dual battery rack wiring & load balance"
                              }
                        ],
                        "subscriptionPlans": {
                              "1_month": 219,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/electrician_bolt.png"
                  }
            ],
            "iconUrl": "http://localhost:5000/uploads/categories/electrician_bolt.png",
            "businessType": "service"
      },
      {
            "id": "cat_delivery",
            "name": "Instant Delivery",
            "icon": "package",
            "color": "#10B981",
            "description": "Pickup & drop documents, packages, medicine & goods within 30 mins",
            "servicesCount": 4,
            "active": true,
            "requiredDocuments": [
                  "aadhaar",
                  "driving_license",
                  "vehicle_rc"
            ],
            "subCategories": [
                  {
                        "id": "sub_quick_courier",
                        "name": "30-Min Instant Courier",
                        "description": "Keys, documents, lunchbox & small parcels up to 5kg",
                        "hasChildCategories": false,
                        "duration": "30 mins",
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 219,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/instant_delivery.png"
                  },
                  {
                        "id": "sub_heavy_parcel",
                        "name": "Large Box & Cargo Drop",
                        "description": "Medium boxes up to 15kg with backpack carrier",
                        "hasChildCategories": false,
                        "duration": "45 mins",
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 219,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/instant_delivery.png"
                  }
            ],
            "iconUrl": "http://localhost:5000/uploads/categories/instant_delivery.png",
            "businessType": "service"
      },
      {
            "id": "cat_mechanic",
            "name": "Mechanics (Bike & Car)",
            "icon": "tool",
            "color": "#EF4444",
            "description": "Breakdown support, tyre puncture, battery jumpstart, servicing",
            "servicesCount": 6,
            "active": true,
            "requiredDocuments": [
                  "aadhaar",
                  "mechanic_cert"
            ],
            "subCategories": [
                  {
                        "id": "sub_bike_repair",
                        "name": "Two-Wheeler Breakdown & Service",
                        "description": "On-spot bike & scooter doorstep service",
                        "hasChildCategories": true,
                        "childCategories": [
                              {
                                    "id": "ch_1609b260",
                                    "name": "Electric Bike",
                                    "duration": "30 mins",
                                    "description": ""
                              }
                        ],
                        "subscriptionPlans": {
                              "1_month": 219,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/mechanic_tools.png"
                  },
                  {
                        "id": "sub_car_repair",
                        "name": "Four-Wheeler Emergency",
                        "description": "Battery jumpstart & car breakdown diagnostic",
                        "hasChildCategories": false,
                        "duration": "30 mins",
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 219,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/mechanic_tools.png"
                  }
            ],
            "iconUrl": "http://localhost:5000/uploads/categories/mechanic_tools.png",
            "businessType": "service"
      },
      {
            "id": "cat_shops",
            "name": "Local Shops & Kirana",
            "icon": "shopping-bag",
            "color": "#8B5CF6",
            "description": "Groceries, fresh vegetables, daily essentials from nearby stores",
            "servicesCount": 15,
            "active": true,
            "requiredDocuments": [
                  "aadhaar",
                  "shop_license_fssai"
            ],
            "subCategories": [
                  {
                        "id": "sub_kirana",
                        "name": "Daily Essentials & Groceries",
                        "description": "Fresh milk, provisions, atta, dal & staples",
                        "hasChildCategories": false,
                        "duration": "20 mins",
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 219,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/local_shop.png"
                  }
            ],
            "iconUrl": "http://localhost:5000/uploads/categories/local_shop.png",
            "businessType": "shop"
      },
      {
            "id": "cat_cleaning",
            "name": "Deep Cleaning & Pest Control",
            "icon": "sparkles",
            "color": "#06B6D4",
            "description": "Full home cleaning, sofa/carpet wash, kitchen & bathroom shine",
            "servicesCount": 5,
            "active": true,
            "requiredDocuments": [
                  "aadhaar"
            ],
            "subCategories": [
                  {
                        "id": "sub_home_deep",
                        "name": "Home Deep Cleaning",
                        "description": "Intense chemical scrub, kitchen grease removal",
                        "hasChildCategories": true,
                        "childCategories": [
                              {
                                    "id": "ch_1bhk",
                                    "name": "1 BHK Complete Home Shine",
                                    "duration": "3-4 hours",
                                    "description": "Floor single-disc machine polish & bathroom descaling"
                              },
                              {
                                    "id": "ch_bath",
                                    "name": "Intense Bathroom Tile Scrub",
                                    "duration": "60 mins",
                                    "description": "Hard water stain removal & sanitization"
                              }
                        ],
                        "subscriptionPlans": {
                              "1_month": 219,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/deep_cleaning.png"
                  },
                  {
                        "id": "sub_pest",
                        "name": "Cockroach & Bug Pest Control",
                        "description": "Odorless herbal gel & spray treatment",
                        "hasChildCategories": false,
                        "duration": "60 mins",
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 219,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/deep_cleaning.png"
                  }
            ],
            "iconUrl": "http://localhost:5000/uploads/categories/deep_cleaning.png",
            "businessType": "service"
      },
      {
            "id": "cat_appliances",
            "name": "Appliance Repairs",
            "icon": "tv",
            "color": "#EC4899",
            "description": "AC service & gas refill, refrigerator, washing machine, microwave",
            "servicesCount": 7,
            "active": true,
            "requiredDocuments": [
                  "aadhaar",
                  "trade_certificate"
            ],
            "subCategories": [
                  {
                        "id": "sub_ac",
                        "name": "Air Conditioner (AC)",
                        "description": "Split, Window, Cassette AC repairs and maintenance",
                        "hasChildCategories": true,
                        "childCategories": [
                              {
                                    "id": "ch_split_ac",
                                    "name": "Split AC Deep Foam Jet Service",
                                    "duration": "45 mins",
                                    "description": "2X cooling booster coil pressure wash"
                              },
                              {
                                    "id": "ch_window_ac",
                                    "name": "Window AC Full Servicing",
                                    "duration": "30 mins",
                                    "description": "Filter cleaning, chemical spray & coil wash"
                              },
                              {
                                    "id": "ch_gas_refill",
                                    "name": "AC Gas Refill & Leak Fix",
                                    "duration": "60 mins",
                                    "description": "R32/R410 refrigerant filling with pressure test"
                              }
                        ],
                        "subscriptionPlans": {
                              "1_month": 219,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/appliance_repairs.png"
                  },
                  {
                        "id": "sub_fridge",
                        "name": "Refrigerator Repair",
                        "description": "Single door, double door & inverter fridge cooling issues",
                        "hasChildCategories": false,
                        "duration": "40 mins",
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 219,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/appliance_repairs.png"
                  },
                  {
                        "id": "sub_washing",
                        "name": "Washing Machine",
                        "description": "Top load, front load & semi-automatic machines",
                        "hasChildCategories": true,
                        "childCategories": [
                              {
                                    "id": "ch_front_load",
                                    "name": "Front Load Drum & Motor Wash",
                                    "duration": "50 mins",
                                    "description": "Deep spin vibration & drum cleaning"
                              },
                              {
                                    "id": "ch_top_load",
                                    "name": "Top Load Pulsator Repair",
                                    "duration": "40 mins",
                                    "description": "Drain valve & belt replacement"
                              }
                        ],
                        "subscriptionPlans": {
                              "1_month": 219,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/appliance_repairs.png"
                  },
                  {
                        "id": "sub_f85515b9",
                        "name": "TV Repair",
                        "description": "",
                        "hasChildCategories": true,
                        "duration": null,
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 219,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/appliance_repairs.png"
                  }
            ],
            "iconUrl": "http://localhost:5000/uploads/categories/appliance_repairs.png",
            "businessType": "service"
      },
      {
            "id": "cat_ab5c5cd1",
            "name": "Lease & Rental",
            "businessType": "rental",
            "icon": "apartment",
            "color": "#F97316",
            "description": "Houses, apartments, shops & commercial spaces for lease and rent",
            "requiredDocuments": [
                  "aadhaar"
            ],
            "subCategories": [
                  {
                        "id": "sub_dcab1be7",
                        "name": "Property & Real Estate Rentals",
                        "description": "",
                        "hasChildCategories": true,
                        "basePrice": null,
                        "duration": null,
                        "childCategories": [
                              {
                                    "id": "ch_10c50ba4",
                                    "name": "Residential",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              },
                              {
                                    "id": "ch_8ba42ac8",
                                    "name": "Commercial",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              },
                              {
                                    "id": "ch_9ea97a33",
                                    "name": "Function halls",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              }
                        ],
                        "iconUrl": "http://localhost:5000/uploads/categories/lease_rental.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_422fa86a",
                        "name": "Vehicle Rentals",
                        "description": "",
                        "hasChildCategories": true,
                        "basePrice": null,
                        "duration": null,
                        "childCategories": [
                              {
                                    "id": "ch_f529ebf4",
                                    "name": "Self-drive cars,/bikes",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              },
                              {
                                    "id": "ch_d73ce9e9",
                                    "name": "Commercial / Goods",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              },
                              {
                                    "id": "ch_ef9deb5e",
                                    "name": "Agriculture",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              }
                        ],
                        "iconUrl": "http://localhost:5000/uploads/categories/lease_rental.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_7e99c1f8",
                        "name": "Event & Party Supplies",
                        "description": "",
                        "hasChildCategories": true,
                        "basePrice": null,
                        "duration": null,
                        "childCategories": [
                              {
                                    "id": "ch_ef95861b",
                                    "name": "Furniture & Tent",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              },
                              {
                                    "id": "ch_7046f475",
                                    "name": "Audio & Visual",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              },
                              {
                                    "id": "ch_eef6e095",
                                    "name": "Catering Items",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              }
                        ],
                        "iconUrl": "http://localhost:5000/uploads/categories/lease_rental.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_295a5d80",
                        "name": "Construction & Tools Equipment",
                        "description": "",
                        "hasChildCategories": true,
                        "basePrice": null,
                        "duration": null,
                        "childCategories": [
                              {
                                    "id": "ch_ba538b5a",
                                    "name": "Building Material:",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              },
                              {
                                    "id": "ch_a0309a5c",
                                    "name": "Power Tools",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              },
                              {
                                    "id": "ch_8aa3aff8",
                                    "name": "Heavy Machinery",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              }
                        ],
                        "iconUrl": "http://localhost:5000/uploads/categories/lease_rental.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_c6d2f7f5",
                        "name": "Electronics & Cameras",
                        "description": "",
                        "hasChildCategories": true,
                        "basePrice": null,
                        "duration": null,
                        "childCategories": [
                              {
                                    "id": "ch_48adff95",
                                    "name": "Photography: DSLR cameras",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              },
                              {
                                    "id": "ch_c33eed72",
                                    "name": "Home Appliances",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              },
                              {
                                    "id": "ch_ea67a114",
                                    "name": "Office/ Laptops/, printers,",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              }
                        ],
                        "iconUrl": "http://localhost:5000/uploads/categories/lease_rental.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_359cf77b",
                        "name": "Clothing & Jewelry",
                        "description": "",
                        "hasChildCategories": true,
                        "basePrice": null,
                        "duration": null,
                        "childCategories": [
                              {
                                    "id": "ch_3e281563",
                                    "name": "Bridal & Groom",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              },
                              {
                                    "id": "ch_954ba312",
                                    "name": "Jewelry",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              },
                              {
                                    "id": "ch_2b1ece4a",
                                    "name": "Kids: Fancy dress",
                                    "basePrice": 299,
                                    "duration": "30 mins",
                                    "description": ""
                              }
                        ],
                        "iconUrl": "http://localhost:5000/uploads/categories/lease_rental.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  }
            ],
            "servicesCount": 2,
            "active": true,
            "iconUrl": "http://localhost:5000/uploads/categories/lease_rental.png"
      },
      {
            "id": "cat_bd22116b",
            "name": "Cable Technicians",
            "icon": "wifi",
            "color": "#3B82F6",
            "description": "WiFi router setup, cable TV, optical fiber & broadband repairs",
            "requiredDocuments": [
                  "aadhaar"
            ],
            "subCategories": [
                  {
                        "id": "sub_1a3bdbe3",
                        "name": "dth SERVICES",
                        "description": "",
                        "hasChildCategories": true,
                        "duration": null,
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 219,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/cable_technicians.png"
                  }
            ],
            "servicesCount": 0,
            "active": true,
            "iconUrl": "http://localhost:5000/uploads/categories/cable_technicians.png",
            "businessType": "service"
      },
      {
            "id": "cat_buy_sell",
            "name": "Buy & Sell (Resale)",
            "icon": "shopping-bag",
            "color": "#059669",
            "description": "Used bikes, mobiles, furniture, cattle & household items (OLX style)",
            "servicesCount": 18,
            "active": true,
            "businessType": "buy_sell",
            "subCategories": [
                  {
                        "id": "sub_resale_bikes",
                        "name": "Second-Hand Bikes & Vehicles",
                        "description": "Used motorcycles, scooties, commercial autos & tractors",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "iconUrl": "http://localhost:5000/uploads/categories/icons8-buying-94_1794295836616.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_resale_electronics",
                        "name": "Used Mobiles & Electronics",
                        "description": "Smartphones, LED TVs, laptops, tabs & cameras",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "iconUrl": "http://localhost:5000/uploads/categories/icons8-buying-94_1794295836616.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_resale_furniture",
                        "name": "Furniture & Home Decor",
                        "description": "Teak cots, sofa sets, almirahs, dining tables & chairs",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "iconUrl": "http://localhost:5000/uploads/categories/icons8-buying-94_1794295836616.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_resale_appliances",
                        "name": "Home Appliances & Gadgets",
                        "description": "Refrigerators, washing machines, coolers, ACs & inverters",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "iconUrl": "http://localhost:5000/uploads/categories/icons8-buying-94_1794295836616.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_resale_cattle",
                        "name": "Cattle & Farm Livestock",
                        "description": "Milking cows, Murrah buffaloes, calves & goats",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "iconUrl": "http://localhost:5000/uploads/categories/icons8-buying-94_1794295836616.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_resale_general",
                        "name": "General & Commercial Items",
                        "description": "Bicycles, gym items, shop counters & workshop tools",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "iconUrl": "http://localhost:5000/uploads/categories/icons8-buying-94_1794295836616.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  }
            ],
            "iconUrl": "http://localhost:5000/uploads/categories/icons8-buying-94_1794295836616.png"
      },
      {
            "id": "cat_education",
            "name": "Colleges & Schools",
            "icon": "graduation-cap",
            "color": "#2563EB",
            "description": "Schools, Junior & Degree Colleges, Polytechnic, ITI & Coaching Centers",
            "servicesCount": 24,
            "active": true,
            "businessType": "education",
            "subCategories": [
                  {
                        "id": "sub_edu_colleges",
                        "name": "Junior & Degree Colleges",
                        "description": "Intermediate MPC/BiPC, B.Sc, B.Com, Degree & PG Colleges",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "iconUrl": "http://localhost:5000/uploads/categories/education_cap.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_edu_schools",
                        "name": "Schools (State & CBSE)",
                        "description": "Play Schools, Primary & High Schools (Nursery to 10th Class)",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "iconUrl": "http://localhost:5000/uploads/categories/education_cap.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_edu_technical",
                        "name": "Technical & Professional",
                        "description": "Engineering (B.Tech), Polytechnic Diploma, ITI & Nursing",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "iconUrl": "http://localhost:5000/uploads/categories/education_cap.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_edu_coaching",
                        "name": "Coaching & Computer Institutes",
                        "description": "School Tuitions, Spoken English, DTP/Tally & Competitive Exams",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "iconUrl": "http://localhost:5000/uploads/categories/education_cap.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  }
            ],
            "iconUrl": "http://localhost:5000/uploads/categories/education_cap.png"
      },
      {
            "id": "cat_jobs",
            "name": "Local Jobs & Vacancies",
            "teluguName": "స్థానిక ఉద్యోగాలు & పనివాళ్ళు",
            "icon": "briefcase",
            "color": "#0D9488",
            "description": "Shop helpers, drivers, delivery boys, computer operators & technicians",
            "servicesCount": 16,
            "active": true,
            "businessType": "jobs",
            "subCategories": [
                  {
                        "id": "sub_jobs_retail",
                        "name": "Shop & Retail Sales",
                        "description": "Kirana helpers, medical stores, cloth shops & sales boys/girls",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "iconUrl": "http://localhost:5000/uploads/categories/local_jobs.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_jobs_drivers",
                        "name": "Drivers & Delivery Staff",
                        "description": "Bike delivery boys, car/auto drivers, tractor & van drivers",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "iconUrl": "http://localhost:5000/uploads/categories/local_jobs.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_jobs_office",
                        "name": "Office, DTP & Accounts",
                        "description": "Computer operators, Tally accountants, receptionist & data entry",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "iconUrl": "http://localhost:5000/uploads/categories/local_jobs.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_jobs_technicians",
                        "name": "Technicians & Workshop Helpers",
                        "description": "Electricians, mechanics, AC repair assistants & welding workers",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "iconUrl": "http://localhost:5000/uploads/categories/local_jobs.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_jobs_hotel",
                        "name": "Hotel, Tea & Restaurant Staff",
                        "description": "Cooks, kitchen helpers, waiters & tea masters",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "iconUrl": "http://localhost:5000/uploads/categories/local_jobs.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_jobs_general",
                        "name": "General Helpers & Labour",
                        "description": "Loading workers, warehouse helpers, farm & domestic helpers",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "iconUrl": "http://localhost:5000/uploads/categories/local_jobs.png",
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  }
            ],
            "iconUrl": "http://localhost:5000/uploads/categories/local_jobs.png"
      },
      {
            "id": "cat_photography",
            "name": "Photography & Videography",
            "nameTe": "ఫోటోగ్రఫీ & వీడియో స్టూడియో",
            "icon": "camera",
            "color": "#8B5CF6",
            "description": "Wedding shoots, photo studio, passport size, drone videography & albums",
            "servicesCount": 12,
            "active": true,
            "requiredDocuments": [
                  "aadhaar",
                  "studio_license_or_portfolio"
            ],
            "subCategories": [
                  {
                        "id": "sub_photo_wedding",
                        "name": "Weddings & Traditional Events",
                        "description": "Full marriage coverage, engagement, reception, saree ceremony & traditional rituals",
                        "hasChildCategories": true,
                        "duration": "Full Day",
                        "childCategories": [
                              {
                                    "id": "ch_wedding_full",
                                    "name": "Traditional + Candid Wedding Shoot Package",
                                    "duration": "1 Full Day",
                                    "description": "2 Photographers, 1 Videographer, 40-Sheet Karizma Album & 4K Teaser"
                              },
                              {
                                    "id": "ch_prewedding",
                                    "name": "Pre-Wedding & Outdoor Couple Shoot",
                                    "duration": "4 Hours",
                                    "description": "Scenic outdoor photoshoot with edited 50 high-res portraits & 1 min cinematic reel"
                              }
                        ],
                        "subscriptionPlans": {
                              "1_month": 299,
                              "3_months": 799,
                              "6_months": 1499,
                              "1_year": 2499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/photo_studio.png"
                  },
                  {
                        "id": "sub_photo_drone",
                        "name": "Drone Shoots & 4K Videography",
                        "description": "Aerial drone coverage for functions, real estate & cinematic video reels",
                        "hasChildCategories": false,
                        "duration": "2 Hours",
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 299,
                              "3_months": 799,
                              "6_months": 1499,
                              "1_year": 2499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/photo_studio.png"
                  },
                  {
                        "id": "sub_photo_studio",
                        "name": "Studio Portrait & Passport Photos",
                        "description": "Urgent passport photos (8 copies in 10 mins), family portraits & laminated photo frames",
                        "hasChildCategories": false,
                        "duration": "15 mins",
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/photo_studio.png"
                  },
                  {
                        "id": "sub_photo_birthday",
                        "name": "Birthday & Baby Photoshoots",
                        "description": "1st birthday event coverage, cute baby theme portraits & cake smash shoot",
                        "hasChildCategories": false,
                        "duration": "2 Hours",
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        },
                        "iconUrl": "http://localhost:5000/uploads/categories/photo_studio.png"
                  }
            ],
            "iconUrl": "http://localhost:5000/uploads/categories/photo_studio.png",
            "businessType": "service"
      },
      {
            "id": "cat_services",
            "name": "Services",
            "icon": "tool",
            "color": "#F97316",
            "description": "Verified local technicians & experts available at your doorstep in Anakapalli & Chodavaram",
            "servicesCount": 8,
            "active": true,
            "businessType": "service",
            "iconUrl": "http://localhost:5000/uploads/categories/icons8-services-94_1794320683381.png",
            "subCategories": [
                  {
                        "id": "sub_serv_photo",
                        "name": "photo graphy",
                        "iconUrl": "http://localhost:5000/uploads/categories/photo_studio.png",
                        "description": "Weddings, events, portrait, baby & drone shoots",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_serv_plumb",
                        "name": "Plumbing Services",
                        "iconUrl": "http://localhost:5000/uploads/categories/plumbing_tap.png",
                        "description": "Taps, shower, motor installation & pipe leakage",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_serv_elec",
                        "name": "Electricians",
                        "iconUrl": "http://localhost:5000/uploads/categories/electrician_bolt.png",
                        "description": "Wiring, switchboard, ceiling fan & inverter setup",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_serv_appl",
                        "name": "Appliance Repairs",
                        "iconUrl": "http://localhost:5000/uploads/categories/appliance_repairs.png",
                        "description": "AC gas refill, refrigerator, washing machine & TV repair",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_serv_clean",
                        "name": "Deep Cleaning & Pest Control",
                        "iconUrl": "http://localhost:5000/uploads/categories/deep_cleaning.png",
                        "description": "Full house deep cleaning & pest control disinfection",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_serv_cable",
                        "name": "Cable Technicians",
                        "iconUrl": "http://localhost:5000/uploads/categories/cable_technicians.png",
                        "description": "WiFi router setup, DTH, optic fiber & broadband repairs",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_serv_mech",
                        "name": "Mechanics (Bike & Car)",
                        "iconUrl": "http://localhost:5000/uploads/categories/mechanic_tools.png",
                        "description": "Puncture, engine oil service, breakdown & emergency towing",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_serv_deliv",
                        "name": "Instant Delivery",
                        "iconUrl": "http://localhost:5000/uploads/categories/instant_delivery.png",
                        "description": "Instant pickup & delivery of parcels within 30 mins",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  }
            ]
      },
      {
            "id": "cat_health",
            "name": "Health & Medical",
            "icon": "heart",
            "color": "#10B981",
            "description": "Clinics, general physicians, pharmacy & diagnostic labs",
            "servicesCount": 4,
            "active": true,
            "businessType": "service",
            "iconUrl": "http://localhost:5000/uploads/categories/icons8-heart-with-pulse-94_1794320736317.png",
            "subCategories": [
                  {
                        "id": "sub_health_clinic",
                        "name": "Clinics & General Physicians",
                        "iconUrl": "http://localhost:5000/uploads/categories/icons8-heart-with-pulse-94_1794320736317.png",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_health_pharmacy",
                        "name": "Medical Stores & Pharmacy",
                        "iconUrl": "http://localhost:5000/uploads/categories/icons8-heart-with-pulse-94_1794320736317.png",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_health_lab",
                        "name": "Diagnostic Labs & Blood Tests",
                        "iconUrl": "http://localhost:5000/uploads/categories/icons8-heart-with-pulse-94_1794320736317.png",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  },
                  {
                        "id": "sub_health_dental",
                        "name": "Dental Care & Tooth Fix",
                        "iconUrl": "http://localhost:5000/uploads/categories/icons8-heart-with-pulse-94_1794320736317.png",
                        "hasChildCategories": false,
                        "childCategories": [],
                        "subscriptionPlans": {
                              "1_month": 199,
                              "3_months": 499,
                              "6_months": 899,
                              "1_year": 1499
                        }
                  }
            ]
      }
],
    services: [
      {
        id: "srv_1",
        categoryId: "cat_plumbing",
        name: "Tap & Shower Repair / Replacement",
        basePrice: 199,
        duration: "30-45 mins",
        description: "Fix leaking taps, new bib cock installation, shower head fixing",
        rating: 4.8,
        totalBookings: 245
      },
      {
        id: "srv_2",
        categoryId: "cat_plumbing",
        name: "Water Tank Cleaning & Motor Fitting",
        basePrice: 699,
        duration: "1-2 hours",
        description: "Comprehensive 5-stage mechanical cleaning and motor connection check",
        rating: 4.9,
        totalBookings: 180
      },
      {
        id: "srv_3",
        categoryId: "cat_electrical",
        name: "Fan Installation / Repair",
        basePrice: 149,
        duration: "20-30 mins",
        description: "Ceiling fan hanging, regulator change, capacitor replacement",
        rating: 4.9,
        totalBookings: 512
      },
      {
        id: "srv_4",
        categoryId: "cat_electrical",
        name: "Complete Home Inspection / Short Circuit Fix",
        basePrice: 349,
        duration: "45-60 mins",
        description: "MCB tripping, burning smell check, phase balancing",
        rating: 4.7,
        totalBookings: 310
      },
      {
        id: "srv_5",
        categoryId: "cat_delivery",
        name: "Hyperlocal Express Parcel Drop",
        basePrice: 49,
        duration: "15-30 mins",
        description: "Pickup from any address and deliver instantly within 10 km",
        rating: 4.9,
        totalBookings: 1420
      },
      {
        id: "srv_6",
        categoryId: "cat_mechanic",
        name: "On-Spot Bike Breakdown & Puncture Repair",
        basePrice: 199,
        duration: "20-40 mins",
        description: "Emergency mechanic reaches your spot for puncture, chain slip or plug issue",
        rating: 4.8,
        totalBookings: 430
      },
      {
        id: "srv_7",
        categoryId: "cat_mechanic",
        name: "Car Battery Jumpstart & Diagnostic",
        basePrice: 399,
        duration: "30 mins",
        description: "Heavy duty jump cables, battery health test, alternator check",
        rating: 4.9,
        totalBookings: 289
      },
      {
        id: "srv_8",
        categoryId: "cat_appliances",
        name: "AC Deep Foam Jet Service",
        basePrice: 499,
        duration: "45 mins",
        description: "2X cooling booster, indoor & outdoor unit coil pressure washing",
        rating: 4.9,
        totalBookings: 890
      }
    ],
    users: [
      {
        id: "usr_admin_1",
        name: "Super Admin",
        email: "admin@loki.com",
        phone: "+91 98765 00001",
        passwordHash: hash("admin123"),
        role: "admin",
        createdAt: new Date().toISOString()
      }
    ],
    providers: [],
    orders: []
  };
};

class Database {
  constructor() {
    this.data = null;
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
        const init = initialData();
        if (!this.data.users || this.data.users.length === 0) {
          this.data.users = init.users;
        }
        if (!this.data.providers) {
          this.data.providers = [];
        }
        if (!this.data.orders) {
          this.data.orders = [];
        }
        if (!this.data.institutes) {
          this.data.institutes = [];
        }
        if (!this.data.institute_inquiries) {
          this.data.institute_inquiries = [];
        }
        if (!this.data.jobs) {
          this.data.jobs = [];
        }
        // Ensure providers have isProfileComplete
        this.data.providers.forEach(p => {
          if (p.kycStatus === 'approved' && p.isProfileComplete === undefined) {
            p.isProfileComplete = true;
          }
        });
      } else {
        this.data = initialData();
        this.save();
      }
    } catch (err) {
      console.error('Failed to load DB, initializing fresh:', err);
      this.data = initialData();
      this.save();
    }
  }

  save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
      try {
        const { getIsConnected } = require('../config/dbConnection');
        if (getIsConnected()) {
          const { syncJsonToMongo } = require('./mongoSync');
          syncJsonToMongo(this.data).catch(() => {});
        }
      } catch (e) {
        // ignore
      }
    } catch (err) {
      console.error('Error saving DB:', err);
    }
  }
}

const dbInstance = new Database();
module.exports = dbInstance;
