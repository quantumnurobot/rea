// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/// @notice PRACTICE ONLY. A tiny token/ETH pool (constant product, 0.3% fee)
/// used by scripts/practice.js on the local Hardhat network to rehearse a
/// launch. It is not audited and must never be deployed to a real network.
/// On launch day use Uniswap on Base instead.
contract PracticePool is ERC20 {
    IERC20 public immutable token;
    uint256 public reserveToken;
    uint256 public reserveEth;

    constructor(IERC20 token_) ERC20("Practice LP", "PRACTICE-LP") {
        token = token_;
    }

    /// Adds liquidity. The caller must approve `amountToken` first.
    function addLiquidity(uint256 amountToken) external payable returns (uint256 lp) {
        token.transferFrom(msg.sender, address(this), amountToken);
        if (totalSupply() == 0) {
            lp = _sqrt(amountToken * msg.value);
        } else {
            uint256 a = (amountToken * totalSupply()) / reserveToken;
            uint256 b = (msg.value * totalSupply()) / reserveEth;
            lp = a < b ? a : b;
        }
        require(lp > 0, "no liquidity");
        reserveToken += amountToken;
        reserveEth += msg.value;
        _mint(msg.sender, lp);
    }

    function removeLiquidity(uint256 lp) external returns (uint256 amountToken, uint256 amountEth) {
        amountToken = (lp * reserveToken) / totalSupply();
        amountEth = (lp * reserveEth) / totalSupply();
        _burn(msg.sender, lp);
        reserveToken -= amountToken;
        reserveEth -= amountEth;
        token.transfer(msg.sender, amountToken);
        payable(msg.sender).transfer(amountEth);
    }

    function quoteBuy(uint256 ethIn) public view returns (uint256) {
        uint256 inFee = ethIn * 997;
        return (inFee * reserveToken) / (reserveEth * 1000 + inFee);
    }

    function quoteSell(uint256 tokenIn) public view returns (uint256) {
        uint256 inFee = tokenIn * 997;
        return (inFee * reserveEth) / (reserveToken * 1000 + inFee);
    }

    function buy() external payable returns (uint256 out) {
        out = quoteBuy(msg.value);
        reserveEth += msg.value;
        reserveToken -= out;
        token.transfer(msg.sender, out);
    }

    /// The caller must approve `tokenIn` first.
    function sell(uint256 tokenIn) external returns (uint256 out) {
        out = quoteSell(tokenIn);
        token.transferFrom(msg.sender, address(this), tokenIn);
        reserveToken += tokenIn;
        reserveEth -= out;
        payable(msg.sender).transfer(out);
    }

    function _sqrt(uint256 y) private pure returns (uint256 z) {
        if (y > 3) {
            z = y;
            uint256 x = y / 2 + 1;
            while (x < z) {
                z = x;
                x = (y / x + x) / 2;
            }
        } else if (y != 0) {
            z = 1;
        }
    }
}
