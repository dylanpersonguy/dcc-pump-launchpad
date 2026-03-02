import json

config = """waves {
  blockchain.type = "CUSTOM"

  blockchain.custom {
    address-scheme-character = "D"

    functionality {
      pre-activated-features = null
      pre-activated-features = {1 = 0, 2 = 0, 3 = 0, 4 = 0, 5 = 0, 6 = 0, 7 = 0, 8 = 0, 9 = 0, 10 = 0, 11 = 0, 12 = 0, 13 = 0, 14 = 0, 15 = 0, 16 = 0}

      double-features-periods-after-height = 0
    }

    genesis {
      average-block-delay = 60s
      initial-base-target = 153722867

      timestamp = 1700000000000
      block-timestamp = 1700000000000

      signature = "2YsDM22n1Wd87ycuNbqJ8NCoKcvr2xnemXstGF3mn1bdJA93FPUg7HPgwg3nJuKdAXBwakSoiJomUi6Hzhf1cxjP"

      initial-balance = 10000000000000000

      transactions = [
        {recipient = "3FPWVGeF537KMrpBjftbTeXCrq6ZEm5dpVL", amount = 10000000000000000}
      ]
    }
  }

  miner {
    enable = yes
    quorum = 0
    interval-after-last-block-then-generation-is-allowed = 999d
    micro-block-interval = 3s
  }

  rest-api {
    enable = yes
    bind-address = "0.0.0.0"
    port = 6869
    api-key-hash = ""
    cors = yes
  }

  wallet {
    seed = "E8kZYpXnUTdo5Wy6FyNfvMW12fQ6WDFWXgs5a6MEz4thNg7hpudkAh6Nj9zmP4J6tvkvMXQUrDxcU5wfWKtC8bKdBkCRL"
    password = ""
  }

  network {
    node-name = "dcc-pump-dev"
    port = 6868
    declared-address = "127.0.0.1:6868"
    known-peers = []
  }
}
"""

with open("/Users/dylanshilts/dcc-pump-launchpad/node/local-devnet.conf", "w") as f:
    f.write(config)

print("Config written successfully")
