// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {VestingWalletCliff} from "@openzeppelin/contracts/finance/VestingWalletCliff.sol";
import {VestingWallet} from "@openzeppelin/contracts/finance/VestingWallet.sol";

/// @notice PRACTICE ONLY: OpenZeppelin's vesting wallet with a cliff, used by
/// scripts/practice.js to show how team tokens unlock over time. On launch
/// day use a public vesting service such as Sablier, or have this reviewed.
contract PracticeVesting is VestingWalletCliff {
    constructor(address beneficiary, uint64 start, uint64 duration, uint64 cliff)
        VestingWallet(beneficiary, start, duration)
        VestingWalletCliff(cliff)
    {}
}
